const Baileys = require("baileys");
const axios = require("axios");
const { default: axiosRetry } = require("axios-retry");
const util = require("node:util");
const moment = require("moment-timezone");
const config = require("./config");
const didYouMean = require("didyoumean");
const pkg = require("../package.json");

axiosRetry(axios, {
    retries: 3,
    retryCondition: (error) => axiosRetry.isNetworkOrIdempotentRequestError(error) || [408, 429].includes(error.response?.status),
    retryDelay: (count) => Math.pow(2, count - 1) * 1000 + Math.random() * 500
});

const baileysVersion = (pkg.dependencies?.baileys || "").replace(/^[a-zA-Z]+:|\/\/[^/]+\//, "").replace(/^[~^>=<]/, "").split(/[#@]/)[0].replace(/\.git$/, "");

const logLevels = {
    trace: {
        prefix: "[~]",
        color: "magenta",
        method: "log",
        order: 0
    },
    debug: {
        prefix: "[*]",
        color: null,
        method: "log",
        order: 1
    },
    info: {
        prefix: "[i]",
        color: "cyan",
        method: "log",
        order: 2
    },
    success: {
        prefix: "[+]",
        color: "green",
        method: "log",
        order: 2
    },
    ready: {
        prefix: "[>]",
        color: "blue",
        method: "log",
        order: 2
    },
    warn: {
        prefix: "[!]",
        color: "yellow",
        method: "warn",
        order: 3
    },
    error: {
        prefix: "[x]",
        color: "red",
        method: "error",
        order: 4
    }
};
let minOrder = 0;
let groupDepth = 0;

const fmtPrefix = (level) => {
    const cfg = logLevels[level];
    if (!cfg) return `[${level.toUpperCase()}]`;
    return cfg.color && util.styleText ? util.styleText(cfg.color, cfg.prefix) : cfg.prefix;
};

const logWrite = (level, ...args) => {
    const cfg = logLevels[level] || {
        method: "log",
        order: 2
    };
    if (cfg.order < minOrder) return;
    (console[cfg.method] || console.log)(("  ".repeat(groupDepth)) + fmtPrefix(level), ...args);
};

const logger = {
    trace: (...a) => logWrite("trace", ...a),
    debug: (...a) => logWrite("debug", ...a),
    info: (...a) => logWrite("info", ...a),
    success: (...a) => logWrite("success", ...a),
    ready: (...a) => logWrite("ready", ...a),
    warn: (...a) => logWrite("warn", ...a),
    error: (...a) => logWrite("error", ...a),
    group(...a) {
        console.group(("  ".repeat(groupDepth)) + fmtPrefix("info"), ...a);
        groupDepth++;
    },
    groupEnd() {
        if (groupDepth > 0) {
            groupDepth--;
            console.groupEnd();
        }
    },
    setLevel(level) {
        if (level in logLevels) minOrder = logLevels[level].order;
    }
};

const APIs = {
    andre: {
        baseURL: "https://andre-api.biz.id"
    },
    faaa: {
        baseURL: "https://api-faa.my.id"
    },
    nexray: {
        baseURL: "https://api.nexray.eu.cc"
    },
    omegatech: {
        baseURL: "https://api.omegatech.app"
    },
    zellrayy: {
        baseURL: "https://zellrayy.com"
    }
};

const api = {
    createUrl(apiNameOrURL, endpoint, params = {}, apiKeyParamName) {
        const entry = APIs[apiNameOrURL];
        const baseURL = entry ? entry.baseURL : new URL(apiNameOrURL).origin;
        const cleanParams = Object.entries(params || {}).filter(([, v]) => v !== undefined && v !== null);
        const queryParams = new URLSearchParams(cleanParams);
        if (apiKeyParamName && entry && "APIKey" in entry) queryParams.set(apiKeyParamName, entry.APIKey);
        const url = new URL(endpoint, baseURL);
        url.search = queryParams.toString();
        return url.toString();
    },
    listUrl: () => APIs
};

const checkOwner = (jid, owner, fromMe) => (Baileys.isLidUser(jid) || Baileys.isPnUser(jid)) && (fromMe || owner.some(o => Baileys.areJidsSameUser(o, jid)));
const extractUrlFromText = (text) => text ? (Baileys.extractUrlFromText(text) || null) : null;
const getBaileysVersion = () => baileysVersion;
const getId = (jid) => Baileys.jidDecode(jid)?.user || jid;
const getPushName = (jid, db) => Baileys.isLidUser(jid) ? (getDb(db.getCollection("users"), jid)?.pushName || "Unknown") : "Unknown";
const getRandomElement = (arr) => Array.isArray(arr) && arr.length ? arr[Math.floor(Math.random() * arr.length)] : null;
const isUrl = (url) => typeof url === "string" && /https?:\/\/[^\s]+/i.test(url);

function applyTemplate(text, vars = {}) {
    if (!text || typeof text !== "string") return "";
    let result = text;
    for (const [key, value] of Object.entries(vars)) {
        if (value === undefined || value === null) continue;
        result = result.replace(new RegExp(`%${key}%`, "g"), String(value));
    }
    return result;
}

function applyBotTemplate(ctx, template) {
    return applyTemplate(template, {
        tag: `@${ctx.getId(ctx.sender.jid)}`,
        name: config.bot.name,
        prefix: ctx.used.prefix,
        command: ctx.used.command,
        footer: config.msg.footer,
        readmore: "\u200E".repeat(4001)
    });
}

function formatExpiration(format, expirationMs, suffix = "tersisa") {
    if (!expirationMs) return "Permanen";
    return `${format.convertMsToDuration(Math.max(0, expirationMs - Date.now()), ["hari", "jam"])} ${suffix}`;
}

function getUserStatus(ctx, senderDb) {
    if (ctx.sender.isOwner()) return "Owner";
    if (senderDb?.premium) return `Premium (${formatExpiration(ctx.format, senderDb.premiumExpiration, "tersisa")})`;
    return "Freemium";
}

function parseDaysDuration(rawArg) {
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

function getTimeInfo() {
    const m = moment(new Date()).tz(config.system.timeZone);
    return {
        yearMonth: m.format("YYYY-MM"),
        hour: m.hour()
    };
}

function isNightRestricted(isOwner, isPremium) {
    if (!config.system.unavailableAtNight || isOwner || isPremium) return false;
    const {
        hour
    } = getTimeInfo();
    return hour >= 0 && hour < 6;
}

function isModeAllowed(mode, {
    isOwner,
    isPremium,
    isGroup,
    isPrivate
}) {
    if (mode === "premium" && !isOwner && !isPremium) return false;
    if (mode === "group" && isPrivate && !isOwner && !isPremium) return false;
    if (mode === "private" && isGroup && !isOwner && !isPremium) return false;
    if (mode === "self" && !isOwner) return false;
    return true;
}

function calculateDelays(totalTargets) {
    if (!totalTargets || totalTargets <= 0) return null;
    const base = totalTargets <= 5 ? 5000 : totalTargets <= 15 ? 10000 : totalTargets <= 30 ? 20000 : 30000;
    const delays = Array.from({
        length: totalTargets
    }, () => Math.floor((base + Math.random() * base) * (0.8 + Math.random() * 0.8)));
    return {
        delays,
        duration: delays.reduce((a, b) => a + b, 0)
    };
}

function calculateDimensions(width, height) {
    const maxSize = 640;
    if (width <= maxSize && height <= maxSize)
        return {
            width,
            height
        };
    const ratio = Math.min(maxSize / width, maxSize / height);
    return {
        width: Math.round(width * ratio),
        height: Math.round(height * ratio)
    };
}

function getBodyFromMsg(msg) {
    let message = Baileys.extractMessageContent(msg.message);
    if (message?.conversation) return message.conversation;
    const contentType = Baileys.getContentType(message);
    if (!contentType) return "";
    message = message[contentType];
    if (message?.nativeFlowResponseMessage) {
        try {
            const params = JSON.parse(message.nativeFlowResponseMessage.paramsJson || "{}");
            return params?.id || params?.display_text || "";
        } catch {}
    }
    return message?.text || message?.caption || message?.selectedId || message?.selectedButtonId || message?.singleSelectReply?.selectedRowId || message?.selectedDisplayText || message?.body?.text || message?.hydratedContentText || message?.contentText || message?.messageText || "";
}

function getDb(collection, id) {
    if (!collection) return null;
    const name = collection.name;
    if (name === "bot")
        return collection.getOrCreate(bot => bot.id === "bot", {
            id: "bot"
        });
    if (name === "users" && Baileys.isLidUser(id))
        return collection.getOrCreate(user => Baileys.areJidsSameUser(user.id, id), {
            id
        });
    if (name === "groups" && Baileys.isJidGroup(id))
        return collection.getOrCreate(group => Baileys.areJidsSameUser(group.id, id), {
            id
        });
    return null;
}

async function getJpegThumbnail(url) {
    try {
        const stream = await Baileys.getHttpStream(url);
        return (await Baileys.extractImageThumb(stream, 300)).buffer;
    } catch {
        return null;
    }
}

function getMessageType(message) {
    message = Baileys.extractMessageContent(message);
    return Baileys.getContentType(message?.interactiveMessage?.header || message);
}

function getReportOwners() {
    const owners = config.owner.report ? [config.owner.id] : [];
    config.owner.co?.forEach(co => co.report && owners.push(co.id));
    return owners.map(owner => owner.find(Baileys.isLidUser) || owner.find(Baileys.isPnUser)).filter(Boolean);
}

async function reportError(ctx, error, useAxios = false, silent = false) {
    const isGroup = ctx.isGroup();
    const senderJid = ctx.sender.jid;
    const senderId = ctx.getId(senderJid);
    const groupJid = isGroup ? ctx.id : null;
    const groupSubject = isGroup ? await ctx.group(groupJid).name() : null;
    const errorText = util.format(error);

    logger.error(`Command error: ${errorText}`);
    if (ctx.sender.isOwner())
        return await ctx.reply(
            `${ctx.format.info("Terjadi kesalahan:")}\n` +
            ctx.format.monospace(errorText)
        );
    if (silent || !config.system.restrict) {
        const reportOwners = getReportOwners();
        if (reportOwners?.length) {
            const {
                delays
            } = calculateDelays(reportOwners.length);
            for (let i = 0; i < reportOwners.length; i++) {
                try {
                    await ctx.replyWithJid(reportOwners[i], {
                        text: `${isGroup ? `Terjadi kesalahan dari grup: @${groupJid} — oleh: @${senderId}` : `Terjadi kesalahan dari: @${senderId}`}\n` +
                            ctx.format.monospace(errorText),
                        mentions: [senderJid],
                        groupMentions: isGroup ? [{
                            groupJid,
                            groupSubject
                        }] : []
                    });
                    await Baileys.delay(delays[i]);
                } catch {}
            }
        }
    }
    await ctx.reply(ctx.format.info(useAxios && error?.response?.status && error.response.status !== 200 ? config.msg.notFound : config.msg.error));
}

function parseCommand(prefix, body) {
    const empty = {
        command: null,
        args: [],
        commandName: null,
        text: null,
        selectedPrefix: null
    };
    if (!body) return empty;
    let selectedPrefix = null;
    if (Array.isArray(prefix)) {
        const prefixes = prefix.includes("") ? [...prefix.filter(p => p !== ""), ""] : prefix;
        selectedPrefix = prefixes.find(pref => body.startsWith(pref));
    } else if (prefix instanceof RegExp) {
        selectedPrefix = body.match(prefix)?.[0] || null;
    } else if (typeof prefix === "string") {
        selectedPrefix = body.startsWith(prefix) ? prefix : null;
    }
    if (!selectedPrefix) return empty;
    const command = body.slice(selectedPrefix.length).trim();
    const parts = command.split(/\s+/);
    const commandName = parts.shift()?.toLowerCase();
    return {
        command,
        args: parts,
        commandName,
        text: command.slice(commandName.length).trimStart(),
        selectedPrefix
    };
}

async function convertWebp(ctx, target) {
    if (!await ctx.requireMedia(["sticker"], ["quoted"])) return null;
    const buffer = await ctx.quoted.msg.media.download();
    if (!buffer) {
        await ctx.reply(ctx.format.info(config.msg.error));
        return null;
    }
    const result = (await ctx.request.post(`https://nekochii-converter.hf.space/webp2${target}`, {
        file: buffer.toString("base64"),
        json: true
    }))?.data?.result;
    if (!result) {
        await ctx.reply(ctx.format.info(config.msg.notFound));
        return null;
    }
    return result;
}

async function replyMedia(ctx, {
    url,
    mediaUrl,
    title,
    document = false,
    audio = true
}) {
    const ext = audio ? "mp3" : "mp4";
    const mimetype = audio ? "audio/mpeg" : "video/mp4";
    const content = document ? {
        document: {
            url: mediaUrl
        },
        fileName: `${title || (audio ? "audio" : "video")}.${ext}`,
        mimetype,
        caption: `❖ ${ctx.format.bold("URL")}: ${url}`
    } : audio ? {
        audio: {
            url: mediaUrl
        },
        mimetype
    } : {
        video: {
            url: mediaUrl
        },
        caption: `❖ ${ctx.format.bold("URL")}: ${url}`
    };
    return await ctx.reply(content);
}

async function handleSetText(ctx, {
    db,
    validKeys,
    listType,
    example
}) {
    const key = ctx.args[0];
    const text = ctx.text?.startsWith(`${key} `) ? ctx.text.slice(key.length + 1) : ctx.quoted?.body;
    if (key?.toLowerCase() === "list") return await ctx.reply(await ctx.list.get(ctx, listType));
    if (!key || !text)
        return await ctx.usage({
            example,
            notes: [
                `Ketik: ${ctx.format.inlineCode(`${ctx.used.prefix + ctx.used.command} list`)} untuk daftar`,
                `Gunakan: ${ctx.format.inlineCode("delete")} untuk hapus`
            ]
        });

    const setKey = key.toLowerCase();
    if (!validKeys.includes(setKey)) return await ctx.reply(ctx.format.info(`Teks ${ctx.format.inlineCode(key)} tidak valid.`));

    if (text.toLowerCase() === "delete") {
        const updatedText = {
            ...db.text
        };
        delete updatedText[setKey];
        db.text = updatedText;
        db.save();
        return await ctx.reply(ctx.format.info(`Teks ${ctx.format.inlineCode(key)} dihapus.`));
    }
    db.text[setKey] = text;
    db.save();
    await ctx.reply(ctx.format.info(`Teks ${ctx.format.inlineCode(key)} disimpan.`));
}

async function getBroadcastableGroups(core, blacklist = []) {
    const groups = await core.groupFetchAllParticipating();
    return Object.values(groups).filter(g => !blacklist.includes(g.id) && !g.announce && !g.isCommunity && !g.isCommunityAnnounce);
}

module.exports = {
    api,
    applyBotTemplate,
    applyTemplate,
    areJidsSameUser: Baileys.areJidsSameUser,
    calculateDelays,
    calculateDimensions,
    checkOwner,
    convertWebp,
    delay: Baileys.delay,
    didYouMean,
    extractUrlFromText,
    formatExpiration,
    getBaileysVersion,
    getBodyFromMsg,
    getBroadcastableGroups,
    getDb,
    getId,
    getJpegThumbnail,
    getMessageType,
    getPushName,
    getRandomElement,
    getReportOwners,
    getTimeInfo,
    getUserStatus,
    handleSetText,
    isModeAllowed,
    isNightRestricted,
    isUrl,
    logger,
    parseCommand,
    parseDaysDuration,
    replyMedia,
    reportError,
    request: axios
};