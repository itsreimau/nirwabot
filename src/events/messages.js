const Baileys = require("baileys");
const config = require("../config");
const { logger } = require("../helper");
const util = require("node:util");

const activityBuffer = new Map();
const spamTracker = new Baileys.TTLCache({
    stdTTL: 10,
    checkperiod: 10,
    maxKeys: 5000
});
const toxicPattern = /(anj(k|g)|ajn?|a?njin|bajingan|b(a?n)?gsa?t|ko?nto?l|me?me?k|pe?pe?k|meki|titi(t|d)|pe?ler|tetek|toket|ngewe|go?blo?k|to?lo?l|idiot|(k|ng)e?nto?(t|d)|jembut|bego|dajj?al|janc(u|o)k|pantek|puki|kimak|kampang|lonte|col(i|mek?)|pelacur|henceu?t|nigga|fuck|dick|bitch|tits|bastard|asshole|dontol|kontoi|ontol)/i;
const autodownloadPlatforms = [
    ["facebook", /(facebook\.com|fb\.watch|fb\.com)/i, "facebookdl"],
    ["instagram", /(instagram\.com|instagr\.am)/i, "instagramdl"],
    ["tiktok", /(tiktok\.com|vt\.tiktok)/i, "tiktokdl"],
    ["youtube", /(youtube\.com|youtu\.be)/i, "youtubevideo"]
];
const antiMediaRules = [
    ["antiaudio", "audio"],
    ["antidocument", "document"],
    ["antiimage", "image"],
    ["antisticker", "sticker"],
    ["antivideo", "video"]
];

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

async function handleWarning(ctx, senderJid, senderId, groupDb) {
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
        const isBotAdmin = await ctx.group().isBotAdmin();
        if (isBotAdmin) {
            await ctx.reply(ctx.format.info(`Anda menerima ${maxWarnings} warning dan akan dikeluarkan.`));
            if (!config.system.restrict) await ctx.group().kick(senderJid);
            groupDb.warnings = warnings.filter(warning => !ctx.helper.areJidsSameUser(warning.id, senderJid));
        } else {
            await ctx.reply(ctx.format.info(`Tidak bisa mengeluarkan Anda (${maxWarnings} warning).`));
        }
    }
    return true;
}

async function handleAntiViolation(ctx, text, senderJid, senderId, groupDb) {
    await ctx.reply(ctx.format.info(text));
    const isBotAdmin = await ctx.group().isBotAdmin();
    if (isBotAdmin) await ctx.delete(ctx.msg.key).catch(() => {});
    if (groupDb.option?.autokick && !config.system.restrict) {
        if (isBotAdmin) await ctx.group().kick(senderJid).catch(() => {});
        return false;
    }
    return await handleWarning(ctx, senderJid, senderId, groupDb);
}

function getAntiViolationReason(ctx, msg, opt, groupJid, senderJid) {
    for (const [type, media] of antiMediaRules) {
        if (opt[type] && ctx.isMedia([media], ["primary"])) return `Jangan kirim ${media}.`;
    }
    if (opt.antigcsw && msg.message?.groupStatusMessageV2?.contextInfo?.isGroupStatus) return "Jangan kirim SW grup, fomo lu?";
    if (opt.antilink && msg.body && ctx.helper.isUrl(msg.body)) return "Jangan kirim link.";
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
            spamTracker.del(spamKey);
            return "Jangan spam, ngelag woy!";
        }
    }
    if (opt.antitagsw && msg.message?.protocolMessage?.type === 25) return "Jangan tag SW, gak ada yg peduli!";
    if (opt.antitoxic && msg.body && toxicPattern.test(msg.body)) return "Jangan toxic, dasar SDM rendah!";
    return null;
}

async function WelcomeHandler(bot, welcome, type, isSimulate = false) {
    const groupJid = welcome.id;
    const groupDb = bot.getDb("groups", groupJid);
    const botDb = bot.getDb("bot");
    const participantJid = welcome.participant.id;

    if (!isSimulate && groupDb.mutebot) return;
    if (!isSimulate && !groupDb.option?.welcome) return;
    if (!isSimulate && !["group", "public"].includes(botDb.mode)) return;
    if (!isSimulate && bot.helper.isNightRestricted(false, false)) return;

    const isWelcome = type === "UserJoin";
    const tag = `@${bot.getId(participantJid)}`;
    const customText = isWelcome ? groupDb.text?.welcome : groupDb.text?.goodbye;
    const client = bot.bot || bot;
    const metadata = await client.core.groupMetadata(groupJid).catch(() => ({}));
    const subject = metadata?.subject || "Grup";
    const text = customText ? bot.helper.applyTemplate(customText, {
        tag,
        subject,
        description: metadata?.description || ""
    }) : (isWelcome ?
        `>ᴗ< ${bot.format.italic(`Selamat datang ${tag} di ${subject}!`)}` :
        `•︵• ${bot.format.italic(`Selamat tinggal, ${tag}!`)}`);

    await bot.sendMessage(groupJid, {
        text,
        mentions: [participantJid]
    });
    if (isWelcome && groupDb.text?.intro)
        await bot.sendMessage(groupJid, {
            text: groupDb.text.intro,
            mentions: [participantJid],
            nativeFlow: [{
                text: "Salin Intro",
                copy: groupDb.text.intro
            }]
        });
}

module.exports = (bot) => {
    bot.ev.setMaxListeners(config.system.maxListeners || 50);
    if (bot.core?.ev) bot.core.ev.setMaxListeners(config.system.maxListeners || 50);

    bot.flushActivity = () => flushActivityBuffer(bot);
    if (bot.activityFlushInterval) clearInterval(bot.activityFlushInterval);
    bot.activityFlushInterval = setInterval(() => flushActivityBuffer(bot), 30000);
    if (bot.activityFlushInterval.unref) bot.activityFlushInterval.unref();

    bot.ev.once("ClientReady", async (b) => {
        logger.ready(`${config.bot.name} by ${config.owner.name}, ready at ${b.user?.id || b.user?.lid}`);
        const botDb = bot.getDb("bot");
        const botRestart = botDb.restart;
        if (botRestart?.id && botRestart?.timestamp && botRestart?.readyAt) {
            bot.readyAt = botRestart.readyAt;
            await bot.sendMessage(botRestart.id, {
                text: bot.format.info(`Restart selesai dalam ${bot.format.convertMsToDuration(Date.now() - botRestart.timestamp)}.`),
                edit: botRestart.key
            });
            botDb.restart = {};
            botDb.save();
        }
        const groupLink = `https://chat.whatsapp.com/${config.bot?.groupJid ? await b.groupInviteCode(config.bot.groupJid).catch(() => "Gr2HXzc5UKFGLEO4Srpgzb") : "Gr2HXzc5UKFGLEO4Srpgzb"}`;
        if (!config.bot.groupLink || config.bot.groupLink !== groupLink) config.set("bot.groupLink", groupLink);
    });

    bot.ev.on("UserJoin", (welcome) => WelcomeHandler(bot, welcome, "UserJoin"));
    bot.ev.on("UserLeave", (welcome) => WelcomeHandler(bot, welcome, "UserLeave"));

    bot.ev.on("MessagesUpsert", async (ctx) => {
        try {
            const {
                msg
            } = ctx;
            if (msg.key.fromMe) return;

            const {
                isGroup,
                isPrivate,
                isOwner,
                botDb,
                senderDb,
                groupDb,
                modeAllowed,
                nightRestricted
            } = ctx.access;
            if (!isGroup && !isPrivate) return;
            if (!senderDb || (isGroup && !groupDb)) return;
            if (!modeAllowed || nightRestricted) return;

            const senderJid = ctx.sender.jid;
            const senderId = ctx.getId(senderJid);
            const senderName = ctx.sender.pushName;
            const groupJid = isGroup ? ctx.id : null;
            const isCmd = ctx.isCmd();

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
                const url = ctx.helper.extractUrlFromText(msg?.body);
                if (url) {
                    for (const [name, pattern, cmdName] of autodownloadPlatforms) {
                        if (pattern.test(url)) {
                            await ctx.reply(ctx.format.info(`Download dari ${name}...`));
                            await bot.forceCommand(ctx.id, cmdName, url, ctx.sender);
                            break;
                        }
                    }
                }
            }

            if (isGroup) {
                let groupDirty = false;
                try {
                    if (!isCmd || isCmd?.didyoumean) {
                        const groupName = await ctx.group().name();
                        logger.trace(`Incoming message from group: ${groupName} (${groupJid}), by: ${senderName} (${senderJid})`);
                    }

                    const muteList = groupDb.mute || [];
                    const activeMutes = muteList.filter(mute => mute.expiration == null || Date.now() < mute.expiration);
                    if (activeMutes.length !== muteList.length) {
                        groupDb.mute = activeMutes;
                        groupDirty = true;
                    }
                    ctx._state.activeMutes = activeMutes;

                    if (groupDb.mutebot) return;
                    if (activeMutes.some(mute => ctx.helper.areJidsSameUser(mute.id, senderJid))) return await ctx.delete(msg.key);

                    const {
                        yearMonth: currentMonth
                    } = ctx.helper.getTimeInfo();
                    recordGroupMessage(groupJid, senderJid, ctx.sender.pushName, currentMonth);

                    if (!isCmd && !isOwner) {
                        const opt = groupDb.option || {};
                        const hasAnyAnti = Object.values(opt).some(Boolean);
                        if (hasAnyAnti && !await ctx.group().isSenderAdmin()) {
                            const violationText = getAntiViolationReason(ctx, msg, opt, groupJid, senderJid);
                            if (violationText && await handleAntiViolation(ctx, violationText, senderJid, senderId, groupDb)) groupDirty = true;
                        }
                    }
                } finally {
                    if (groupDirty) groupDb.save();
                }
            }

            if (isPrivate && (!isCmd || isCmd?.didyoumean)) logger.trace(`Incoming message from: ${senderName} (${senderJid})`);
        } catch (error) {
            logger.error(`MessagesUpsert error: ${util.format(error)}`);
        }
    });
};

module.exports.WelcomeHandler = WelcomeHandler;