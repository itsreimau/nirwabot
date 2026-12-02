const Baileys = require("baileys");
const api = require("./api");
const format = require("./format");
const { Group, GroupData } = require("./group");
const helper = require("./helper");
const list = require("./list");
const axios = require("../utils/http");
const config = require("../runtime/config");
const util = require("node:util");
const { uguu } = require("@neoxr/helper");

class Ctx {
    constructor(opts) {
        this._self = opts.self;
        this._client = opts.client;
        this._msg = this._self.m;
        this._sender = this._self.sender;
        this._used = opts.used;
        this._args = opts.args;
        this._text = opts.text;
        this._db = this._self.db;
    }

    get bot() {
        return this._self;
    }
    get core() {
        return this._client;
    }
    get id() {
        return this._msg.key.remoteJid;
    }
    get store() {
        return this._self.store;
    }
    get body() {
        return this._msg.body;
    }
    get used() {
        return this._used;
    }
    get args() {
        return this._args;
    }
    get text() {
        return this._text;
    }

    get sender() {
        return {
            ...this._sender,
            isOwner: () => helper.checkOwner(this._sender.phoneNumber || this._sender.jid, this._self.owner, this._msg.key.fromMe)
        };
    }

    get me() {
        const user = this._client?.user;
        return user ? {
            ...user,
            readyAt: this._self.readyAt
        } : null;
    }

    get db() {
        const bot = this._db.getCollection("bot");
        const users = this._db.getCollection("users");
        const groups = this._db.getCollection("groups");
        return {
            core: this._db,
            users,
            groups,
            bot: helper.getDb(bot),
            user: helper.getDb(users, this._sender.jid),
            group: this.isGroup() ? helper.getDb(groups, this.id) : null
        };
    }

    get api() {
        return api;
    }
    get format() {
        return format;
    }
    get helper() {
        return helper;
    }
    get list() {
        return list;
    }
    get request() {
        return axios;
    }

    get quoted() {
        const context = this._msg.message?.[this.getMessageType()]?.contextInfo || {};
        if (!context?.quotedMessage) return null;
        const raw = context.quotedMessage;
        const chat = context.remoteJid || this.id;
        const senderJid = context.participant || chat;
        const fakeMsg = {
            key: {
                remoteJid: chat,
                id: context.stanzaId,
                fromMe: Baileys.areJidsSameUser(senderJid, this.me?.lid) || Baileys.areJidsSameUser(senderJid, this.me?.id),
                participant: Baileys.isJidGroup(chat) ? senderJid : null
            },
            message: raw,
            messageType: helper.getMessageType(raw),
            body: helper.getBodyFromMsg({
                message: raw
            }),
            pushName: helper.getPushName(senderJid, this._db)
        };
        return new Ctx({
            used: this._used,
            args: this._args,
            text: this._text,
            self: {
                ...this._self,
                m: fakeMsg,
                sender: {
                    jid: senderJid,
                    phoneNumber: null,
                    pushName: fakeMsg.pushName
                }
            },
            client: this._client
        });
    }

    get msg() {
        const message = Baileys.extractMessageContent(this._msg.message);
        return {
            ...this._msg,
            message,
            messageType: helper.getMessageType(message),
            media: {
                download: () =>
                    this._downloadMediaMessage({
                        message
                    }),
                upload: () =>
                    this._uploadMediaMessage({
                        message
                    })
            }
        };
    }

    get groups() {
        return new Group(this);
    }

    isGroup() {
        return Baileys.isJidGroup(this.id);
    }
    isPrivate() {
        return Baileys.isPnUser(this.id) || Baileys.isLidUser(this.id);
    }

    group(jid = this.id, useCache = true) {
        return Baileys.isJidGroup(jid) ? new GroupData(this, jid, useCache) : null;
    }

    flag(rules = {}) {
        const parsed = util.parseArgs({
            args: (this._text || "").split(" "),
            options: rules,
            allowPositionals: true,
            strict: false
        });
        return {
            input: parsed.positionals.join(" "),
            ...parsed.values
        };
    }

    async target(priority = ["quoted", "mentioned", "text"]) {
        const strategies = {
            mentioned: async () => {
                const mentioned = await this.getMentioned();
                return mentioned.length && {
                    id: mentioned[0],
                    source: "mentioned"
                };
            },
            text: () => {
                const number = this.args[0]?.replace(/[^\d]/g, "");
                return number && {
                    id: number + Baileys.S_WHATSAPP_NET,
                    source: "text"
                };
            },
            text_group: () => {
                const number = this.args[0]?.replace(/[^\d]/g, "");
                return number && {
                    id: `${number}@g.us`,
                    source: "text_group"
                };
            },
            quoted: () =>
                this.quoted?.sender?.jid && {
                    id: this.quoted.sender.jid,
                    source: "quoted"
                }
        };
        for (const type of priority) {
            const strategy = strategies[type];
            if (!strategy) continue;
            const result = await strategy();
            if (result) {
                if (Baileys.isPnUser(result.id)) {
                    try {
                        result.id = (await this.core.findUserId(result.id)).lid;
                    } catch {}
                }
                return result;
            }
        }
        return {
            id: null,
            source: null
        };
    }

    isMedia(types, sources = ["primary", "quoted"]) {
        const map = {
            audio: "audioMessage",
            document: ["documentMessage", "documentWithCaptionMessage"],
            image: "imageMessage",
            sticker: "stickerMessage",
            text: ["conversation", "extendedTextMessage"],
            video: "videoMessage"
        };
        for (const source of sources) {
            const type = source === "primary" ? this.getMessageType() : this.quoted?.getMessageType();
            if (!type) continue;
            for (const media of types) {
                const mapped = map[media];
                if (!mapped) continue;
                if (Array.isArray(mapped) ? mapped.includes(type) : type === mapped) return media;
            }
        }
        return false;
    }

    async usage(options = {}) {
        const {
            example
        } = options;
        const text = format.generateInstruction({
            used: this._used,
            ...options
        });
        const mentions = [...(example?.match(/@(\d+)/g) || [])].map(mention => mention.slice(1) + Baileys.S_WHATSAPP_NET);
        await this.reply(mentions.length ? {
            text,
            mentions
        } : text);
        return null;
    }

    async requireText(example, {
        text = this._text,
        allowQuoted = true,
        ...options
    } = {}) {
        return text || (allowQuoted ? this.quoted?.body : null) || await this.usage({
            example,
            ...options
        });
    }

    async requireUrl(example, {
        url = this._args[0],
        ...options
    } = {}) {
        const candidate = url || helper.extractUrlFromText(this.quoted?.body);
        if (!candidate) return await this.usage({
            example,
            ...options
        });
        if (helper.isUrl(candidate)) return candidate;
        await this.reply(format.info(config.msg.invalidUrl));
        return null;
    }

    async requireMedia(types, sources = ["primary", "quoted"]) {
        return this.isMedia(types, sources) || await this.usage({
            actions: sources.map(source => source === "primary" ? "send" : "reply"),
            types
        });
    }

    isCmd() {
        const result = helper.parseCommand(this._self.prefix, this._msg.body);
        if (!result.commandName) return null;
        const commandsList = Array.from(this._self.cmd.values() || []);
        const matched = commandsList.filter(cmd => cmd.name.toLowerCase() === result.commandName || (Array.isArray(cmd.aliases) && cmd.aliases.includes(result.commandName)) || cmd.aliases === result.commandName);
        if (matched.length)
            return {
                msg: result.text,
                prefix: result.selectedPrefix,
                name: result.commandName,
                input: result.text
            };
        const candidates = commandsList.flatMap(cmd => [cmd.name, ...(cmd.aliases || [])]);
        const suggestion = helper.didYouMean(result.commandName, candidates);
        return suggestion ? {
            msg: result.text,
            prefix: result.selectedPrefix,
            didyoumean: suggestion,
            input: result.text
        } : null;
    }

    async _downloadMediaMessage(message) {
        try {
            return await Baileys.downloadMediaMessage(message?.interactiveMessage?.header || message, "buffer", {}, {
                logger: this._self.logger,
                reuploadRequest: this._client.updateMediaMessage
            });
        } catch {
            return null;
        }
    }

    async _uploadMediaMessage(message) {
        try {
            const buffer = await this._downloadMediaMessage(message);
            return Buffer.isBuffer(buffer) ? (await uguu(buffer)).data.url : null;
        } catch {
            return null;
        }
    }
}

const CtxMixin = require("./ctx-actions");
for (const name of Object.getOwnPropertyNames(CtxMixin.prototype)) {
    if (name !== "constructor") Object.defineProperty(Ctx.prototype, name, Object.getOwnPropertyDescriptor(CtxMixin.prototype, name));
}

module.exports = Ctx;