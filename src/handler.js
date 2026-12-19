import { Utilities, parseCommand } from "@itsliaaa/starforge";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import util from "node:util";
import * as format from "./lib/format.js";
import { applyTemplate, detectMedia, extractUrl, getJidUser, getTimeInfo, isBotGroupAdmin, isGroupAdmin, isModeAllowed, isNightRestricted, isOwner, isSameJid, isValidUrl } from "./lib/helpers.js";

const prefixes = new Set([".", "#", "/", "!"]);

const toxicPattern = /(anj(k|g)|ajn?|a?njin|bajingan|b(a?n)?gsa?t|ko?nto?l|me?me?k|pe?pe?k|meki|titi(t|d)|pe?ler|tetek|toket|ngewe|go?blo?k|to?lo?l|idiot|(k|ng)e?nto?(t|d)|jembut|bego|dajj?al|janc(u|o)k|pantek|puki|kimak|kampang|lonte|col(i|mek?)|pelacur|henceu?t|nigga|fuck|dick|bitch|tits|bastard|asshole|dontol|kontoi|ontol)/i;

const autodlPlatforms = [
    ["Facebook", /(facebook\.com|fb\.watch|fb\.com)/i, "facebookdl"],
    ["Instagram", /(instagram\.com|instagr\.am)/i, "instagramdl"],
    ["TikTok", /(tiktok\.com|vt\.tiktok)/i, "tiktokdl"],
    ["YouTube", /(youtube\.com|youtu\.be)/i, "youtubevideo"]
];

const antiMediaRules = [
    ["antiaudio", "audio"],
    ["antidocument", "document"],
    ["antiimage", "image"],
    ["antisticker", "sticker"],
    ["antivideo", "video"]
];

function walkJsFiles(dir) {
    const results = [];
    for (const entry of readdirSync(dir, {
            withFileTypes: true
        })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) results.push(...walkJsFiles(full));
        else if (entry.isFile() && entry.name.endsWith(".js")) results.push(full);
    }
    return results.sort((a, b) => a.localeCompare(b));
}

export async function loadCommands(commandsDir) {
    const commands = new Map();
    const commandIndex = new Map();
    const hears = [];

    for (const file of walkJsFiles(commandsDir)) {
        try {
            const mod = await import(pathToFileURL(file).href);
            const exported = mod.default;
            const items = (Array.isArray(exported) ? exported : [exported]).filter(Boolean);

            for (const item of items) {
                if (item.type === "hears" && item.match && typeof item.run === "function") {
                    hears.push(item);
                    continue;
                }
                if (!item.name || typeof item.run !== "function") continue;

                commands.set(item.name, item);
                commandIndex.set(item.name.toLowerCase(), item);

                const aliases = Array.isArray(item.aliases) ? item.aliases : item.aliases ? [item.aliases] : [];
                for (const alias of aliases) commandIndex.set(String(alias).toLowerCase(), item);
            }
        } catch (error) {
            console.error(`[commands] Failed to load ${file}:`, error.message);
        }
    }

    console.log(`[commands] Loaded ${commands.size} commands and ${hears.length} hears handlers.`);
    return {
        commands,
        commandIndex,
        hears
    };
}

function findClosestCommand(input, commandIndex) {
    const target = input.toLowerCase();
    let bestName = null;
    let bestDistance = Infinity;

    for (const key of commandIndex.keys()) {
        const dist = Utilities.levenshtein(target, key);
        if (dist < bestDistance) {
            bestDistance = dist;
            bestName = key;
        }
    }

    if (!bestName) return null;
    const maxAllowed = Math.max(1, Math.floor(target.length * 0.4));
    return bestDistance <= Math.min(2, maxAllowed) ? bestName : null;
}

export async function handleGroupEvent({
    client,
    db,
    config,
    groupJid,
    participantJid,
    type,
    simulate = false
}) {
    if (!groupJid || !participantJid) return;

    const group = db.getGroup(groupJid);
    const settings = db.settings;

    if (!simulate) {
        if (group.mutebot) return;
        if (!group.options?.welcome) return;
        if (!["group", "public"].includes(settings.mode)) return;
        if (isNightRestricted(config, false, false)) return;
    }

    const isJoin = type === "join";
    const tag = `@${getJidUser(participantJid)}`;
    const metadata = await client.group.queryGroupMetadata(groupJid).catch(() => ({}));
    const subject = metadata?.subject || "Grup";
    const customText = isJoin ? group.text?.welcome : group.text?.goodbye;

    const text = customText ? applyTemplate(customText, {
        tag,
        subject,
        description: metadata?.desc || "",
    }) : isJoin ? `Selamat datang ${tag} di ${subject}.` : `Selamat tinggal ${tag}.`;

    await client.sendText(groupJid, text, null, {
        mentions: [participantJid]
    });

    if (isJoin && group.text?.intro)
        await client.sendInteractive(groupJid, [{
            text: "Salin Intro",
            copy: group.text.intro
        }], null, {
            text: group.text.intro
        }, undefined).catch(async () => {
            await client.sendText(groupJid, group.text.intro, null, {
                mentions: [participantJid]
            })
        });
}

export function createMessageHandler({
    client,
    db,
    config,
    registry
}) {
    const {
        commands,
        commandIndex,
        hears
    } = registry;
    const cooldowns = new Map();
    const spamTracker = new Map();
    const groupMetaCache = new Map();

    async function getGroupMetadataCached(groupJid) {
        const cached = groupMetaCache.get(groupJid);
        if (cached && Date.now() - cached.ts < 30_000) return cached.data;
        const data = await client.group.queryGroupMetadata(groupJid).catch(() => null);
        if (data)
            groupMetaCache.set(groupJid, {
                data,
                ts: Date.now()
            });
        return data;
    }

    function isOnCooldown(cmdName, chatJid, senderKey) {
        if (!config.cooldownMs || config.cooldownMs <= 0) return false;
        const key = `${cmdName}:${chatJid}:${senderKey}`;
        const expiresAt = cooldowns.get(key);
        if (expiresAt && expiresAt > Date.now()) return true;
        cooldowns.set(key, Date.now() + config.cooldownMs);

        if (cooldowns.size > 2000) {
            const now = Date.now();
            for (const [k, exp] of cooldowns.entries()) {
                if (exp <= now) cooldowns.delete(k);
            }
        }
        return false;
    }

    function recordGroupActivity(group, senderJid, pushName) {
        const {
            yearMonth
        } = getTimeInfo(config.timeZone);
        if (group.lastTopResetMonth && group.lastTopResetMonth !== yearMonth) group.members = (group.members || []).map(member => ({
            ...member,
            sent: 0
        }));
        group.lastTopResetMonth = yearMonth;

        group.members ||= [];
        const existing = group.members.find(member => isSameJid(member.id, senderJid));
        if (existing) {
            existing.sent = (existing.sent || 0) + 1;
            if (pushName) existing.pushName = pushName;
        } else {
            group.members.push({
                id: senderJid,
                sent: 1,
                pushName: pushName || "Unknown"
            });
        }
        db.save();
    }

    function checkAntiViolation(m, opt, groupJid, senderKey) {
        for (const [optKey, mediaType] of antiMediaRules) {
            if (opt[optKey] && detectMedia(m, [mediaType], ["primary"])) return `Jangan kirim ${mediaType} di grup ini.`;
        }

        if (opt.antigcsw && Utilities.isGroupStatus(m.message)) return "Dilarang mengirim group status di sini.";

        if (opt.antilink && m.text && isValidUrl(m.text)) return "Dilarang mengirim link di grup ini.";

        if (opt.antispam) {
            const now = Date.now();
            const key = `${groupJid}:${senderKey}`;
            const prev = spamTracker.get(key) || {
                count: 0,
                lastAt: 0
            };
            const count = now - prev.lastAt < 5000 ? prev.count + 1 : 1;
            spamTracker.set(key, {
                count,
                lastAt: now
            });
            if (count > 5) {
                spamTracker.delete(key);
                return "Jangan spam pesan.";
            }
        }

        if (opt.antitagsw && m.message?.protocolMessage?.type === 25) return "Dilarang tag status di grup ini.";

        if (opt.antitoxic && m.text && toxicPattern.test(m.text)) return "Jaga bahasa Anda di grup ini.";

        return null;
    }

    async function enforceGroupViolation(m, reason, senderJid, group, metadata) {
        await m.reply(reason);
        const botAdmin = isBotGroupAdmin(metadata, client);
        if (botAdmin)
            await client.message.send(m.chat, {
                type: "revoke",
                target: m.key
            }).catch(() => {});

        if (group.options?.autokick && !config.restrict) {
            if (botAdmin) await client.group.removeParticipants(m.chat, [senderJid]).catch(() => {});
            return;
        }

        group.warnings ||= [];
        const maxWarnings = group.maxWarnings || 3;
        const entry = group.warnings.find(w => isSameJid(w.id, senderJid));
        const count = (entry?.count || 0) + 1;
        if (entry) entry.count = count;
        else
            group.warnings.push({
                id: senderJid,
                count
            });

        await client.sendText(m.chat, `Warning ${count}/${maxWarnings} untuk @${getJidUser(senderJid)}.`, m, {
            mentions: [senderJid]
        });

        if (count >= maxWarnings) {
            if (botAdmin && !config.restrict) {
                await m.reply(`Mencapai batas warning (${maxWarnings}/${maxWarnings}). Dikeluarkan.`);
                await client.group.removeParticipants(m.chat, [senderJid]).catch(() => {});
                group.warnings = group.warnings.filter(w => !isSameJid(w.id, senderJid));
            } else {
                await m.reply(`Mencapai batas warning (${maxWarnings}/${maxWarnings}), tetapi bot tidak dapat mengeluarkan anggota.`);
            }
        }
        db.save();
    }

    async function validatePermissions(m, cmd, {
        user,
        group,
        metadata,
        isOwnerUser,
        isAdmin
    }) {
        const perms = cmd.permissions || {};

        if (user.banned && cmd.name !== "owner") {
            await m.reply("Anda dibanned.");
            return false;
        }
        if (perms.owner && !isOwnerUser) {
            await m.reply("Hanya owner.");
            return false;
        }
        if (perms.group && !m.isGroup) {
            await m.reply("Hanya di grup.");
            return false;
        }
        if (perms.private && m.isGroup) {
            await m.reply("Hanya di private chat.");
            return false;
        }
        if (perms.admin && m.isGroup && !isOwnerUser && !isAdmin) {
            await m.reply("Hanya admin grup.");
            return false;
        }
        if (perms.botAdmin && m.isGroup && !isBotGroupAdmin(metadata, client)) {
            await m.reply("Bot harus menjadi admin grup.");
            return false;
        }
        if (perms.premium && !isOwnerUser && !user.premium) {
            await m.reply("Hanya untuk pengguna premium.");
            return false;
        }
        if (perms.restrict && config.restrict) {
            await m.reply("Fitur ini sedang dibatasi.");
            return false;
        }
        if (isNightRestricted(config, isOwnerUser, user.premium)) {
            await m.reply("Bot sedang istirahat (00.00-06.00).");
            return false;
        }
        if (!isOwnerUser && !user.premium && isOnCooldown(cmd.name, m.chat, m.senderLid || m.sender)) {
            await m.react("⏳").catch(() => {});
            return false;
        }

        return true;
    }

    async function reportError(m, error, isOwnerUser) {
        const text = util.format(error);
        console.error("[error]", text);
        if (isOwnerUser) await m.reply(`Error:\n${format.monospace(text)}`).catch(() => {});
        await m.reply("Terjadi kesalahan. Coba lagi nanti.").catch(() => {});
        return;
    }

    async function runCommandByName(m, cmdName, rawText, {
        user,
        group,
        isOwnerUser
    }) {
        const cmd = commandIndex.get(cmdName.toLowerCase());
        if (!cmd) return;
        const prefix = db.settings.lastPrefix || ".";
        const args = rawText ? rawText.trim().split(/\s+/) : [];
        const metadata = m.isGroup ? await getGroupMetadataCached(m.chat) : null;
        const isAdmin = m.isGroup ? isGroupAdmin(metadata, m.senderLid || m.sender) : false;

        const ok = await validatePermissions(m, cmd, {
            user,
            group,
            metadata,
            isOwnerUser,
            isAdmin
        });
        if (!ok) return;

        await cmd.run({
            client,
            m,
            args,
            text: rawText,
            prefix,
            command: cmd.name,
            db,
            config,
            commands,
            metadata
        });
    }

    return async function onMessage(m) {
        try {
            if (!m || m.isBroadcast || m.isNewsletter) return;
            if (!m.isGroup && !m.isPrivate) return;
            if (m.fromMe && !config.selfReply) return;

            const senderKey = m.senderLid || m.sender;
            if (!senderKey) return;

            const isOwnerUser = isOwner(senderKey, config.ownerJids, m.fromMe) || (m.sender && isOwner(m.sender, config.ownerJids, m.fromMe));
            const user = db.getUser(senderKey, m.pushName);
            const settings = db.settings;

            const modeAllowed = isModeAllowed(settings.mode, {
                isOwnerUser,
                isPremium: user.premium,
                isGroup: m.isGroup,
                isPrivate: m.isPrivate
            });
            if (!modeAllowed) return;

            if (settings.autoRead)
                await client.message.sendReceipt(m, {
                    type: "read"
                }).catch(() => {});

            const group = m.isGroup ? db.getGroup(m.chat) : null;
            let metadata = null;

            if (m.isGroup && group) {
                const now = Date.now();
                const activeMutes = (group.mute || []).filter(item => item.expiration == null || item.expiration > now);
                if (activeMutes.length !== (group.mute || []).length) {
                    group.mute = activeMutes;
                    db.save();
                }

                if (activeMutes.some(item => isSameJid(item.id, senderKey))) {
                    metadata = await getGroupMetadataCached(m.chat);
                    if (isBotGroupAdmin(metadata, client))
                        await client.message.send(m.chat, {
                            type: "revoke",
                            target: m.key
                        }).catch(() => {});
                    return;
                }

                recordGroupActivity(group, senderKey, m.pushName);
            }

            if (m.text) {
                const matchedHears = hears.filter(h => h.match instanceof RegExp ? h.match.test(m.text) : h.match === m.text);
                if (matchedHears.length) {
                    for (const item of matchedHears) {
                        try {
                            await item.run({
                                client,
                                m,
                                db,
                                config,
                                commands,
                                isOwnerUser
                            });
                        } catch (error) {
                            if (!item.silentError) await reportError(m, error, isOwnerUser);
                            else await m.reply(format.monospace(util.format(error))).catch(() => {});
                        }
                    }
                    return;
                }
            }

            const parsed = parseCommand(m, prefixes);
            const hasCommand = Boolean(parsed?.prefix && parsed?.command);

            if (hasCommand) {
                if (settings.lastPrefix !== parsed.prefix) {
                    settings.lastPrefix = parsed.prefix;
                    db.save();
                }

                const cmd = commandIndex.get(parsed.command.toLowerCase());
                if (!cmd) {
                    const suggestion = findClosestCommand(parsed.command, commandIndex);
                    if (suggestion) {
                        await client.sendInteractive(m.chat, [{
                            text: "Jalankan",
                            id: `${parsed.prefix}${suggestion} ${parsed.text}`.trim()
                        }], m, {
                            text: `Perintah tidak ditemukan. Mungkin maksud Anda: ${format.inlineCode(parsed.prefix + suggestion)}?`
                        }).catch(async () => await m.reply(`Perintah tidak ditemukan. Mungkin maksud Anda: ${format.inlineCode(parsed.prefix + suggestion)}?`));
                    }
                    return;
                }

                if (m.isGroup) metadata ||= await getGroupMetadataCached(m.chat);
                const isAdmin = m.isGroup ? isGroupAdmin(metadata, senderKey) : false;

                if (m.isGroup && group.mutebot && !isOwnerUser && !isAdmin) {
                    const isUnmuteBot = cmd.name === "unmute" && parsed.args[0]?.toLowerCase() === "bot";
                    if (!isUnmuteBot) return;
                }

                const allowed = await validatePermissions(m, cmd, {
                    user,
                    group,
                    metadata,
                    isOwnerUser,
                    isAdmin
                });
                if (!allowed) return;

                await client.presence.sendChatstate(m.chat, {
                    state: "composing"
                }).catch(() => {});
                try {
                    await cmd.run({
                        client,
                        m,
                        args: parsed.args,
                        text: parsed.text,
                        prefix: parsed.prefix,
                        command: parsed.command.toLowerCase(),
                        db,
                        config,
                        commands,
                        metadata
                    });
                } catch (error) {
                    await reportError(m, error, isOwnerUser);
                } finally {
                    await client.presence.sendChatstate(m.chat, {
                        state: "paused"
                    }).catch(() => {});
                }
                return;
            }

            if (m.isGroup && group && !group.mutebot && !isOwnerUser) {
                const opt = group.options || {};
                if (Object.values(opt).some(Boolean)) {
                    metadata ||= await getGroupMetadataCached(m.chat);
                    if (!isGroupAdmin(metadata, senderKey)) {
                        const violation = checkAntiViolation(m, opt, m.chat, senderKey);
                        if (violation) {
                            await enforceGroupViolation(m, violation, senderKey, group, metadata);
                            return;
                        }
                    }
                }
            }

            if (user.autodl && m.text) {
                const url = extractUrl(m.text);
                if (url) {
                    for (const [label, pattern, cmdName] of autodlPlatforms) {
                        if (pattern.test(url)) {
                            await m.reply(`Mengunduh dari ${label}...`);
                            await runCommandByName(m, cmdName, url, {
                                user,
                                group,
                                isOwnerUser
                            }).catch(error => reportError(m, error, isOwnerUser));
                            break;
                        }
                    }
                }
            }
        } catch (error) {
            console.error("[handler] Unhandled error:", util.format(error));
        }
    };
}