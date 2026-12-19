import { Scraper, Utilities } from "@itsliaaa/starforge";
import { Jimp } from "jimp";
import { parseArgs } from "node:util";
import { request } from "./api.js";
import * as format from "./format.js";

export function getJidUser(jid) {
    if (!jid) return "";
    return String(jid).split("@")[0].split(":")[0];
}

export function isSameJid(a, b) {
    if (!a || !b) return false;
    if (Utilities.isSameUserJid(a, b)) return true;
    return getJidUser(a) === getJidUser(b) && a.split("@")[1] === b.split("@")[1];
}

export function extractUrl(text) {
    if (!text || typeof text !== "string") return null;
    const match = text.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/i);
    return match ? match[0] : null;
}

export function isValidUrl(url) {
    if (typeof url !== "string" || !url.trim()) return false;
    return Utilities.isURL(url) || /^https?:\/\/[^\s]+$/i.test(url.trim());
}

export function parseFlag(text, rules = {}) {
    const raw = (text || "").trim();
    const parsed = parseArgs({
        args: raw ? raw.split(/\s+/) : [],
        options: rules,
        allowPositionals: true,
        strict: false
    });
    return {
        input: parsed.positionals.join(" "),
        ...parsed.values
    };
}

export async function resolveJid(client, jid) {
    if (!jid)
        return {
            phoneNumber: null,
            lid: null
        };
    try {
        return await client.resolveUserJid(jid);
    } catch {
        return {
            phoneNumber: Utilities.isJidPn(jid) ? jid : null,
            lid: Utilities.isJidLid(jid) ? jid : null
        };
    }
}

export async function getTarget(client, m, args = [], priority = ["quoted", "mentioned", "text"]) {
    const strategies = {
        mentioned: () => {
            const mentioned = m.mentionedJid?.[0];
            return mentioned ? {
                id: mentioned,
                source: "mentioned"
            } : null;
        },
        text: () => {
            const num = args[0]?.replace(/[^\d]/g, "");
            return num ? {
                id: `${num}@s.whatsapp.net`,
                source: "text"
            } : null;
        },
        text_group: () => {
            const num = args[0]?.replace(/[^\d]/g, "");
            return num ? {
                id: `${num}@g.us`,
                source: "text_group"
            } : null;
        },
        quoted: () => {
            const qid = m.quoted?.senderLid || m.quoted?.sender;
            return qid ? {
                id: qid,
                source: "quoted"
            } : null;
        }
    };

    for (const type of priority) {
        const result = strategies[type]?.();
        if (!result) continue;

        if (Utilities.isJidPn(result.id)) {
            const resolved = await resolveJid(client, result.id);
            if (resolved?.lid) result.id = resolved.lid;
        }
        return result;
    }

    return {
        id: null,
        source: null
    };
}

export function detectMedia(m, types = [], sources = ["primary", "quoted"]) {
    const mediaTypes = {
        audio: ["audioMessage"],
        document: ["documentMessage", "documentWithCaptionMessage"],
        image: ["imageMessage"],
        sticker: ["stickerMessage"],
        text: ["conversation", "extendedTextMessage"],
        video: ["videoMessage"]
    };

    for (const source of sources) {
        const msgType = source === "primary" ? m.msgType : m.quoted?.msgType;
        if (!msgType) continue;
        for (const type of types) {
            const mapped = mediaTypes[type];
            if (mapped?.includes(msgType)) return type;
        }
    }
    return null;
}

export async function usage(m, {
    prefix = ".",
    command = "",
    actions = ["send"],
    types = ["text"],
    example,
    notes,
    flags
} = {}) {
    const actionLabels = {
        send: "Kirim",
        reply: "Balas"
    };
    const typeLabels = {
        audio: "audio",
        document: "dokumen",
        image: "gambar",
        sticker: "stiker",
        text: "teks",
        video: "video",
        viewOnce: "sekali lihat"
    };

    const joinList = (items) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} atau ${items.at(-1)}` : items[0]);

    const actionText = actions.map(a => actionLabels[a] || a).join("/");
    const typeText = joinList(types.map(t => typeLabels[t] || t));

    const lines = [`${actionText} ${typeText}.`];
    if (example && command) lines.push(`Contoh: ${format.inlineCode(`${prefix}${command} ${example}`)}`);
    if (Array.isArray(notes) && notes.length) {
        lines.push("Catatan:");
        for (const note of notes) lines.push(`- ${note}`);
    }
    if (flags && Object.keys(flags).length) {
        lines.push("Flag:");
        for (const [flag, desc] of Object.entries(flags)) lines.push(`- ${format.inlineCode(flag)}: ${desc}`);
    }

    const text = lines.join("\n");
    const mentions = [...(example?.match(/@(\d+)/g) || [])].map(x => `${x.slice(1)}@s.whatsapp.net`);
    await m.reply(text, mentions.length ? {
        mentions
    } : undefined);
    return null;
}

export async function requireText(m, text, example, {
    prefix = ".",
    command = "",
    allowQuoted = true,
    notes,
    flags
} = {}) {
    const value = (text || "").trim() || (allowQuoted ? (m.quoted?.text || "").trim() : "");
    if (value) return value;
    await usage(m, {
        prefix,
        command,
        example,
        notes,
        flags
    });
    return null;
}

export async function requireUrl(m, rawUrl, example, {
    prefix = ".",
    command = "",
    notes,
    flags
} = {}) {
    const candidate = (rawUrl || "").trim() || extractUrl(m.quoted?.text);
    if (!candidate) {
        await usage(m, {
            prefix,
            command,
            example,
            notes,
            flags
        });
        return null;
    }
    if (!isValidUrl(candidate)) {
        await m.reply("URL tidak valid.");
        return null;
    }
    return candidate;
}

export async function requireMedia(m, types, {
    prefix = ".",
    command = "",
    sources = ["primary", "quoted"],
    example,
    notes,
    flags
} = {}) {
    const detected = detectMedia(m, types, sources);
    if (detected) return detected;
    await usage(m, {
        prefix,
        command,
        actions: sources.map(s => (s === "primary" ? "send" : "reply")),
        types,
        example,
        notes,
        flags
    });
    return null;
}

export async function downloadMedia(client, m, sources = ["primary", "quoted"]) {
    for (const source of sources) {
        try {
            if (source === "primary" && m.isMedia) {
                const buf = await m.download();
                if (buf?.length) return Buffer.from(buf);
                const buf = await client.message.downloadBytes(m);
                if (buf?.length) return Buffer.from(buf);
            }
            if (source === "quoted" && m.quoted?.isMedia) {
                const buf = await m.quoted.download();
                if (buf?.length) return Buffer.from(buf);
                const target = m.quoted.fakeObj || m.quoted.message;
                if (target) {
                    const buf = await client.message.downloadBytes(target);
                    if (buf?.length) return Buffer.from(buf);
                }
            }
        } catch {}
    }
    return null;
}

export async function uploadMedia(client, m, sources = ["primary", "quoted"]) {
    const buffer = await downloadMedia(client, m, sources);
    if (!buffer) return null;

    const normalize = (res) => {
        if (!res) return null;
        if (typeof res === "string") return res.startsWith("http") ? res : null;
        return res?.data?.url || res?.url || res?.result || res?.link || null;
    };

    try {
        const url = normalize(await Scraper.puticu(buffer));
        if (url && /^https?:\/\//.test(url)) return url;
    } catch {}
    return null;
}

export async function convertWebp(client, m, target, {
    prefix,
    command
} = {}) {
    if (!(await requireMedia(m, ["sticker"], {
            prefix,
            command,
            sources: ["quoted"]
        }))) return null;
    const buffer = await downloadMedia(client, m, ["quoted"]);
    if (!buffer) {
        await m.reply("Gagal mengunduh stiker.");
        return null;
    }
    const res = await request.post(`https://nekochii-converter.hf.space/webp2${target}`, {
        file: buffer.toString("base64"),
        json: true
    });
    const result = res?.data?.result;
    if (!result) {
        await m.reply("Konversi gagal.");
        return null;
    }
    return result;
}

export function isOwner(jid, ownerJids = [], fromMe = false) {
    if (fromMe) return true;
    if (!jid) return false;
    return ownerJids.some(owner => isSameJid(owner, jid));
}

export async function syncOwnerLids(client, ownerJids = []) {
    const resolvedSet = new Set(ownerJids.filter(Boolean));
    for (const jid of ownerJids) {
        const pair = await resolveJid(client, jid);
        if (pair?.phoneNumber) resolvedSet.add(pair.phoneNumber);
        if (pair?.lid) resolvedSet.add(pair.lid);
    }
    return [...resolvedSet];
}

export function isGroupParticipantMatch(participant, jid) {
    if (!participant || !jid) return false;
    return [participant.jid, participant.lid, participant.phoneNumber].some(id => id && isSameJid(id, jid));
}

export function isGroupAdmin(metadata, jid) {
    const p = metadata?.participants?.find(item => isGroupParticipantMatch(item, jid));
    return Boolean(p && (p.isAdmin || p.isSuperAdmin));
}

export function isGroupOwner(metadata, jid) {
    const p = metadata?.participants?.find(item => isGroupParticipantMatch(item, jid));
    return Boolean(p?.isSuperAdmin);
}

export function isBotGroupAdmin(metadata, client) {
    const creds = client.getCredentials?.();
    const candidates = [creds?.meJid, creds?.meLid].filter(Boolean);
    return candidates.some(id => isGroupAdmin(metadata, id));
}

export function getTimeInfo(timeZone = "Asia/Jakarta") {
    const now = new Date();
    const fmt = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        hour: "2-digit",
        hour12: false
    });
    const parts = Object.fromEntries(fmt.formatToParts(now).map(p => [p.type, p.value]));
    return {
        yearMonth: `${parts.year}-${parts.month}`,
        hour: Number(parts.hour) % 24
    };
}

export function isNightRestricted(config, isOwnerUser, isPremium) {
    if (!config.unavailableAtNight || isOwnerUser || isPremium) return false;
    const {
        hour
    } = getTimeInfo(config.timeZone);
    return hour >= 0 && hour < 6;
}

export function isModeAllowed(mode, {
    isOwnerUser,
    isPremium,
    isGroup,
    isPrivate
}) {
    if (mode === "premium" && !isOwnerUser && !isPremium) return false;
    if (mode === "group" && isPrivate && !isOwnerUser && !isPremium) return false;
    if (mode === "private" && isGroup && !isOwnerUser && !isPremium) return false;
    if (mode === "self" && !isOwnerUser) return false;
    return true;
}

export function parseDaysDuration(rawArg) {
    if (rawArg === undefined || rawArg === null || rawArg === "")
        return {
            valid: true,
            days: null
        };
    const days = Number(rawArg);
    if (!Number.isFinite(days) || days <= 0)
        return {
            valid: false,
            days: null
        };
    return {
        valid: true,
        days
    };
}

export function formatExpiration(expirationMs, suffix = "tersisa") {
    if (!expirationMs) return "Permanen";
    const remaining = Math.max(0, expirationMs - Date.now());
    return `${format.formatDuration(remaining, ["hari", "jam"])} ${suffix}`;
}

export function getUserStatus(user, isOwnerUser) {
    if (isOwnerUser) return "Owner";
    if (user?.premium) return `Premium (${formatExpiration(user.premiumExp)})`;
    return "Freemium";
}

export function applyTemplate(text, vars = {}) {
    if (!text || typeof text !== "string") return "";
    let result = text;
    for (const [key, value] of Object.entries(vars)) {
        if (value === undefined || value === null) continue;
        result = result.replace(new RegExp(`%${key}%`, "g"), String(value));
    }
    return result;
}

export function applyBotTemplate(template, {
    m,
    prefix,
    command,
    config
}) {
    return applyTemplate(template, {
        tag: `@${getJidUser(m.senderLid || m.sender)}`,
        name: config.botName,
        prefix,
        command,
        footer: config.botName,
        readmore: "\u200E".repeat(4001)
    });
}

export function getRandomElement(arr) {
    if (!Array.isArray(arr) || !arr.length) return null;
    return arr[Math.floor(Math.random() * arr.length)];
}

export function calculateDelays(totalTargets) {
    if (!totalTargets || totalTargets <= 0)
        return {
            delays: [],
            duration: 0
        };
    const base = totalTargets <= 5 ? 3000 : totalTargets <= 15 ? 6000 : totalTargets <= 30 ? 12000 : 20000;
    const delays = Array.from({
        length: totalTargets
    }, () => Math.floor((base + Math.random() * base) * (0.8 + Math.random() * 0.6)));
    return {
        delays,
        duration: delays.reduce((a, b) => a + b, 0)
    };
}

export async function resizeProfilePicture(buffer) {
    const image = await Jimp.read(buffer);
    image.cover({
        w: 640,
        h: 640
    });
    return await image.getBuffer("image/jpeg", {
        quality: 90
    });
}

export async function replyMedia(client, m, {
    url,
    mediaUrl,
    title,
    document = false,
    audio = true
}) {
    const ext = audio ? "mp3" : "mp4";
    const mimetype = audio ? "audio/mpeg" : "video/mp4";

    if (document)
        return await client.sendMedia(m.chat, mediaUrl, `URL: ${url}`, m, {
            document: true,
            fileName: `${title || (audio ? "audio" : "video")}.${ext}`,
            mimetype
        });

    if (audio)
        return await client.sendMedia(m.chat, mediaUrl, "", m, {
            audio: true,
            mimetype
        });

    return await client.sendMedia(m.chat, mediaUrl, `URL: ${url}`, m, {
        mimetype
    });
}

export async function handleSetText(m, {
    targetObj,
    validKeys,
    prefix,
    command,
    example,
    listText,
    onSave
}) {
    const args = (m.text || "").trim().split(/\s+/).slice(1);
    const key = args[0];
    const rest = args.slice(1).join(" ") || m.quoted?.text || "";

    if (key?.toLowerCase() === "list") return await m.reply(listText);

    if (!key || !rest)
        return await usage(m, {
            prefix,
            command,
            example,
            notes: [
                `Ketik ${format.inlineCode(`${prefix}${command} list`)} untuk daftar`,
                `Gunakan ${format.inlineCode("delete")} untuk menghapus`
            ]
        });

    const setKey = key.toLowerCase();
    if (!validKeys.includes(setKey)) return await m.reply(`Teks "${key}" tidak valid.`);

    targetObj.text ||= {};
    if (rest.toLowerCase() === "delete") {
        delete targetObj.text[setKey];
        onSave();
        return await m.reply(`Teks "${setKey}" dihapus.`);
    }

    targetObj.text[setKey] = rest;
    onSave();
    await m.reply(`Teks "${setKey}" disimpan.`);
}

export async function getBroadcastableGroups(client, blacklist = []) {
    const groups = await client.group.queryAllGroups();
    return groups.filter(g => !blacklist.includes(g.jid) && !g.announce && !g.isParentGroup && !g.defaultSubgroup);
}