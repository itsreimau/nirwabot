const config = require("../runtime/config");
const logger = require("../utils/logger");
const util = require("node:util");

const activityBuffer = new Map();
const spamTracker = new Map();

function flushActivityBuffer(bot) {
    if (!activityBuffer.size || !bot?.db) return;
    const groupsCol = bot.db.getCollection("groups");
    if (!groupsCol) return;
    for (const [groupJid, entry] of activityBuffer.entries()) {
        const groupDb = bot.helper.getDb(groupsCol, groupJid);
        if (!groupDb) continue;
        if (groupDb.lastTopResetMonth && groupDb.lastTopResetMonth !== entry.month) {
            groupDb.members = (groupDb.members || []).map(member => ({
                ...member,
                sent: 0
            }));
            groupDb.lastTopResetMonth = entry.month;
        } else if (!groupDb.lastTopResetMonth) {
            groupDb.lastTopResetMonth = entry.month;
        }
        const members = groupDb.members || [];
        for (const [senderJid, stats] of entry.users.entries()) {
            const existing = members.find(member => bot.helper.areJidsSameUser(member.id, senderJid));
            if (existing) {
                existing.sent = (existing.sent || 0) + stats.count;
                if (stats.pushName) existing.pushName = stats.pushName;
            } else {
                members.push({
                    id: senderJid,
                    sent: stats.count,
                    pushName: stats.pushName
                });
            }
        }
        groupDb.members = members;
        groupDb.save();
    }
    activityBuffer.clear();
}

function recordGroupMessage(groupJid, senderJid, pushName, currentMonth) {
    let groupEntry = activityBuffer.get(groupJid);
    if (!groupEntry || groupEntry.month !== currentMonth) {
        groupEntry = {
            month: currentMonth,
            users: new Map()
        };
        activityBuffer.set(groupJid, groupEntry);
    }
    const prev = groupEntry.users.get(senderJid) || {
        count: 0,
        pushName: "Unknown"
    };
    groupEntry.users.set(senderJid, {
        count: prev.count + 1,
        pushName: pushName || prev.pushName
    });
}

async function handleWarning(ctx, senderJid, senderId, groupJid, groupDb) {
    const {
        maxwarnings: maxWarnings,
        warnings
    } = groupDb;
    const senderWarning = warnings.find(warning => ctx.helper.areJidsSameUser(warning.id, senderJid));
    const count = (senderWarning?.count || 0) + 1;
    if (senderWarning) senderWarning.count = count;
    else
        warnings.push({
            id: senderJid,
            count
        });
    groupDb.warnings = warnings;
    await ctx.reply({
        text: ctx.format.info(`Warning ${count}/${maxWarnings} untuk @${senderId}.`),
        mentions: [senderJid]
    });
    if (count >= maxWarnings) {
        const isBotAdmin = await ctx.group(groupJid, !config.system.selfReply).isBotAdmin();
        if (isBotAdmin) {
            await ctx.reply(ctx.format.info(`Anda menerima ${maxWarnings} warning dan akan dikeluarkan.`));
            if (!config.system.restrict) await ctx.group().kick(senderJid);
            groupDb.warnings = warnings.filter(warning => !ctx.helper.areJidsSameUser(warning.id, senderJid));
        } else {
            await ctx.reply(ctx.format.info(`Tidak bisa mengeluarkan Anda (${maxWarnings} warning).`));
        }
    }
    groupDb.save();
}

async function handleAntiViolation(ctx, text, senderJid, senderId, groupJid, groupDb) {
    await ctx.reply(ctx.format.info(text));
    await ctx.delete(ctx.msg.key);
    if (groupDb.option?.autokick || !config.system.restrict) await ctx.group().kick(senderJid);
    else await handleWarning(ctx, senderJid, senderId, groupJid, groupDb);
}

module.exports = (bot) => {
    bot.flushActivity = () => flushActivityBuffer(bot);
    if (bot.activityFlushInterval) clearInterval(bot.activityFlushInterval);
    bot.activityFlushInterval = setInterval(() => flushActivityBuffer(bot), 30000);
    if (bot.activityFlushInterval.unref) bot.activityFlushInterval.unref();

    bot.ev.on("MessagesUpsert", async (ctx) => {
        try {
            const {
                msg
            } = ctx;
            if (msg.key.fromMe) return;

            const isGroup = ctx.isGroup();
            const isPrivate = ctx.isPrivate();
            if (!isGroup && !isPrivate) return;

            const senderJid = ctx.sender.jid;
            const senderId = ctx.getId(senderJid);
            const senderName = ctx.sender.pushName;
            const groupJid = isGroup ? ctx.id : null;

            const isOwner = ctx.sender.isOwner();
            const isCmd = ctx.isCmd();

            const botDb = ctx.db.bot;
            const senderDb = ctx.db.user;
            const groupDb = ctx.db.group;
            if (!senderDb || (isGroup && !groupDb)) return;

            if (senderDb.premium && senderDb.premiumExpiration != null && Date.now() >= senderDb.premiumExpiration) {
                senderDb.premium = false;
                senderDb.premiumExpiration = null;
                senderDb.save();
            }
            const mode = ctx.helper.isModeAllowed(botDb.mode, {
                isOwner,
                isPremium: senderDb.premium,
                isGroup,
                isPrivate
            });
            if (!mode) return;

            if (ctx.helper.isNightRestricted(isOwner, senderDb.premium)) return;

            if (isCmd?.prefix && botDb?.lastPrefix !== isCmd.prefix) {
                botDb.lastPrefix = isCmd.prefix;
                botDb.save();
            }

            if (isCmd?.didyoumean)
                await ctx.reply({
                    text: ctx.format.info(`Apakah maksud Anda ${ctx.format.inlineCode(isCmd.prefix + isCmd.didyoumean)}?`),
                    buttons: [{
                        text: "Ya, benar.",
                        id: `${isCmd.prefix + isCmd.didyoumean} ${isCmd.input}`
                    }]
                });

            if (senderDb.autodownload && !isCmd) {
                const urlPatterns = {
                    facebook: /(facebook\.com|fb\.watch|fb\.com)/i,
                    instagram: /(instagram\.com|instagr\.am)/i,
                    tiktok: /(tiktok\.com|vt\.tiktok)/i,
                    youtube: /(youtube\.com|youtu\.be)/i
                };
                const platformCommands = {
                    facebook: "facebookdl",
                    instagram: "instagramdl",
                    tiktok: "tiktokdl",
                    youtube: "youtubevideo"
                };
                const url = ctx.helper.extractUrlFromText(msg?.body);
                if (url) {
                    for (const [key, pattern] of Object.entries(urlPatterns)) {
                        if (pattern.test(url)) {
                            await ctx.reply(ctx.format.info(`Download dari ${key}...`));
                            await bot.forceCommand(ctx.id, platformCommands[key], url, ctx.sender);
                            break;
                        }
                    }
                }
            }

            const senderAfk = senderDb.afk;
            if (msg.body && (senderAfk?.reason || senderAfk?.timestamp)) {
                await ctx.reply(ctx.format.info(`Anda kembali setelah AFK${senderAfk.reason ? ` (${ctx.format.inlineCode(senderAfk.reason)})` : ""} selama ${ctx.format.convertMsToDuration(Date.now() - senderAfk.timestamp)}.`));
                senderDb.afk = {};
                senderDb.save();
            }

            if (isGroup) {
                if (!isCmd || isCmd?.didyoumean) {
                    const groupName = await ctx.group().name();
                    logger.trace(`Incoming message from group: ${groupName} (${groupJid}), by: ${senderName} (${senderJid})`);
                }

                if (groupDb.sewa && groupDb.sewaExpiration != null && Date.now() >= groupDb.sewaExpiration) {
                    groupDb.sewa = false;
                    groupDb.sewaExpiration = null;
                    groupDb.save();
                }

                if (groupDb.mutebot) return;
                const muteList = groupDb.mute || [];
                const activeMutes = muteList.filter(mute => mute.expiration == null || Date.now() < mute.expiration);
                if (activeMutes.length !== muteList.length) {
                    groupDb.mute = activeMutes;
                    groupDb.save();
                }
                if (activeMutes.some(mute => ctx.helper.areJidsSameUser(mute.id, senderJid))) return await ctx.delete(msg.key);

                const {
                    yearMonth: currentMonth
                } = ctx.helper.getTimeInfo();
                recordGroupMessage(groupJid, senderJid, ctx.sender.pushName, currentMonth);

                if (!isCmd && !isOwner) {
                    const opt = groupDb.option || {};
                    const hasAnyAnti = opt.antiaudio || opt.antidocument || opt.antiimage || opt.antisticker || opt.antivideo || opt.antigcsw || opt.antilink || opt.antispam || opt.antitagsw || opt.antitoxic;
                    if (hasAnyAnti && !await ctx.group().isSenderAdmin()) {
                        const antiActions = [
                            ["antiaudio", "audio"],
                            ["antidocument", "document"],
                            ["antiimage", "image"],
                            ["antisticker", "sticker"],
                            ["antivideo", "video"]
                        ];
                        for (const [type, media] of antiActions) {
                            if (opt[type] && ctx.isMedia([media], ["primary"])) await handleAntiViolation(ctx, `Jangan kirim ${media}.`, senderJid, senderId, groupJid, groupDb);
                        }
                        if (opt.antigcsw && msg.message?.groupStatusMessageV2?.contextInfo?.isGroupStatus) await handleAntiViolation(ctx, "Jangan kirim SW grup, fomo lu?", senderJid, senderId, groupJid, groupDb);
                        if (opt.antilink && msg.body && ctx.helper.isUrl(msg.body)) await handleAntiViolation(ctx, "Jangan kirim link.", senderJid, senderId, groupJid, groupDb);
                        if (opt.antispam) {
                            const now = Date.now();
                            const spamKey = `${groupJid}:${senderJid}`;
                            const prev = spamTracker.get(spamKey) || {
                                count: 0,
                                lastMessageTime: 0
                            };
                            const count = now - prev.lastMessageTime < 5000 ? prev.count + 1 : 1;
                            spamTracker.set(spamKey, {
                                count,
                                lastMessageTime: now
                            });
                            if (count > 5) {
                                spamTracker.delete(spamKey);
                                await handleAntiViolation(ctx, "Jangan spam, ngelag woy!", senderJid, senderId, groupJid, groupDb);
                            }
                        }
                        if (opt.antitagsw && msg.message?.protocolMessage?.type === 25) await handleAntiViolation(ctx, "Jangan tag SW, gak ada yg peduli!", senderJid, senderId, groupJid, groupDb);
                        if (opt.antitoxic && msg.body && /(anj(k|g)|ajn?|a?njin|bajingan|b(a?n)?gsa?t|ko?nto?l|me?me?k|pe?pe?k|meki|titi(t|d)|pe?ler|tetek|toket|ngewe|go?blo?k|to?lo?l|idiot|(k|ng)e?nto?(t|d)|jembut|bego|dajj?al|janc(u|o)k|pantek|puki|kimak|kampang|lonte|col(i|mek?)|pelacur|henceu?t|nigga|fuck|dick|bitch|tits|bastard|asshole|dontol|kontoi|ontol)/i.test(msg.body)) await handleAntiViolation(ctx, "Jangan toxic, dasar SDM rendah!", senderJid, senderId, groupJid, groupDb);
                    }
                }

                const afkMentions = ctx.quoted ? [ctx.quoted.sender.jid] : await ctx.getMentioned();
                for (const mention of afkMentions) {
                    const mentionAfk = ctx.getDb("users", mention)?.afk || {};
                    if (mentionAfk.reason || mentionAfk.timestamp)
                        await ctx.reply({
                            text: ctx.format.info(`Jangan ganggu! @${ctx.getId(mention)} sedang AFK ${mentionAfk.reason ? `(${ctx.format.inlineCode(mentionAfk.reason)})` : ""} selama ${ctx.format.convertMsToDuration(Date.now() - mentionAfk.timestamp)}.`),
                            mentions: [mention]
                        });
                }
            }

            if (isPrivate && (!isCmd || isCmd?.didyoumean)) logger.trace(`Incoming message from: ${senderName} (${senderJid})`);
        } catch (error) {
            logger.error(`MessagesUpsert error: ${util.format(error)}`);
        }
    });
};