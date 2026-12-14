const Baileys = require("baileys");
const helper = require("./helper");
const format = require("./format");
const { createGroupHelper, createGroupsHelper } = require("./group");
const util = require("node:util");
const config = require("./config");
const { catbox } = require("@neoxr/helper");
const EventEmitter = require("node:events");
const pino = require("pino");
const qrcode = require("qrcode-terminal");
const SimplDB = require("simpl.db");
const vCard = require("vcard-parser");
const WASF = require("wa-sticker-formatter");
const fs = require("node:fs");

const {
    logger
} = helper;

class Ctx {
    constructor(opts) {
        this._self = opts.self;
        this._client = opts.client;
        this._msg = opts.m;
        this._sender = opts.sender;
        this._used = opts.used;
        this._args = opts.args;
        this._text = opts.text;
        this._state = opts.state || {};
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
    get api() {
        return helper.api;
    }
    get format() {
        return format;
    }
    get helper() {
        return helper;
    }
    get list() {
        return format.list;
    }
    get request() {
        return helper.request;
    }
    get groups() {
        return createGroupsHelper(this);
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

    get access() {
        if (this._state.access) return this._state.access;
        const isGroup = this.isGroup();
        const isPrivate = this.isPrivate();
        const isOwner = this.sender.isOwner();
        const {
            bot: botDb,
            user: senderDb,
            group: groupDb
        } = this.db;
        if (!this._state.senderSynced && senderDb?.premium && senderDb.premiumExpiration != null && Date.now() >= senderDb.premiumExpiration) {
            senderDb.premium = false;
            senderDb.premiumExpiration = null;
            senderDb.save();
            this._state.senderSynced = true;
        }
        const isPremium = Boolean(senderDb?.premium);
        this._state.access = {
            isGroup,
            isPrivate,
            isOwner,
            isPremium,
            isPrivileged: isOwner || isPremium,
            botDb,
            senderDb,
            groupDb,
            modeAllowed: helper.isModeAllowed(botDb?.mode, {
                isOwner,
                isPremium,
                isGroup,
                isPrivate
            }),
            nightRestricted: helper.isNightRestricted(isOwner, isPremium)
        };
        return this._state.access;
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
            self: this._self,
            m: fakeMsg,
            sender: {
                jid: senderJid,
                phoneNumber: null,
                pushName: fakeMsg.pushName
            },
            state: this._state,
            client: this._client
        });
    }

    get msg() {
        if (this._msgCache) return this._msgCache;
        const message = Baileys.extractMessageContent(this._msg.message);
        this._msgCache = {
            ...this._msg,
            message,
            messageType: helper.getMessageType(message),
            media: {
                download: () => this._downloadMediaMessage({
                    message
                }),
                upload: () => this._uploadMediaMessage({
                    message
                })
            }
        };
        return this._msgCache;
    }

    isGroup() {
        return Baileys.isJidGroup(this.id);
    }
    isPrivate() {
        return Baileys.isPnUser(this.id) || Baileys.isLidUser(this.id);
    }
    group(jid = this.id) {
        return Baileys.isJidGroup(jid) ? createGroupHelper(this, jid) : null;
    }

    flag(rules = {}) {
        const raw = (this._text || "").trim();
        const parsed = util.parseArgs({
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
                const num = this.args[0]?.replace(/[^\d]/g, "");
                return num && {
                    id: num + Baileys.S_WHATSAPP_NET,
                    source: "text"
                };
            },
            text_group: () => {
                const num = this.args[0]?.replace(/[^\d]/g, "");
                return num && {
                    id: `${num}@g.us`,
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
            const result = await strategies[type]?.();
            if (result) {
                if (Baileys.isPnUser(result.id)) {
                    try {
                        const resolved = await this.core.findUserId(result.id);
                        if (resolved?.lid) result.id = resolved.lid;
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
                if (mapped && (Array.isArray(mapped) ? mapped.includes(type) : type === mapped)) return media;
            }
        }
        return false;
    }

    async usage(options = {}) {
        const text = format.generateInstruction({
            used: this._used,
            ...options
        });
        const mentions = [...(options.example?.match(/@(\d+)/g) || [])].map(m => m.slice(1) + Baileys.S_WHATSAPP_NET);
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
            actions: sources.map(s => s === "primary" ? "send" : "reply"),
            types
        });
    }

    isCmd() {
        const result = helper.parseCommand(this._self.prefix, this._msg.body);
        if (!result.commandName) return null;
        if (this._self.getCommand(result.commandName))
            return {
                msg: result.text,
                prefix: result.selectedPrefix,
                name: result.commandName,
                input: result.text
            };
        const suggestion = helper.didYouMean(result.commandName, this._self.getCommandCandidates());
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
            return Buffer.isBuffer(buffer) ? (await catbox(buffer)).data.url : null;
        } catch {
            return null;
        }
    }

    read() {
        return this._client.readMessages([this._msg.key]);
    }
    block(jid = this._sender.jid) {
        return this._client.updateBlockStatus(jid, "block");
    }
    unblock(jid = this._sender.jid) {
        return this._client.updateBlockStatus(jid, "unblock");
    }
    bio(text, options) {
        return this._client.updateTextStatus(text, options);
    }
    async fetchBio(jid = this._sender.jid) {
        return (await this._client.fetchTextStatus(jid))?.[0] || null;
    }
    simulateTyping() {
        return this._client.sendPresenceUpdate("composing", this.id);
    }
    simulateRecording() {
        return this._client.sendPresenceUpdate("recording", this.id);
    }
    sendMessage(jid, content, options = {}) {
        return this._self.sendMessage(jid, content, options);
    }
    reply(content, options = {}) {
        return this._self.sendMessage(this.id, content, {
            ...options,
            quoted: this._msg
        });
    }
    replyWithJid(jid, content, options = {}) {
        return this._self.sendMessage(jid, content, {
            ...options,
            quoted: this._msg
        });
    }
    react(jid, emoji, key) {
        return this._self.sendMessage(jid, {
            react: {
                text: emoji,
                key: key || this._msg.key
            }
        });
    }
    replyReact(emoji, key) {
        return this.react(this.id, emoji, key);
    }
    deleteMessage(jid, key) {
        return this._self.sendMessage(jid, {
            delete: key
        });
    }
    delete(key) {
        return this.deleteMessage(this.id, key);
    }
    editMessage(jid, newText, key) {
        return this._self.sendMessage(jid, {
            text: newText,
            edit: key
        });
    }
    edit(newText, key) {
        return this.editMessage(this.id, newText, key);
    }
    getMessageType() {
        return this.msg.messageType;
    }
    async getMentioned() {
        return this._msg.message?.[this.getMessageType()]?.contextInfo?.mentionedJid || [];
    }
    getDevice(id = this._msg.key.id) {
        return Baileys.getDevice(id);
    }
    checkOwner(jid = this._sender.jid, fromMe = false) {
        return helper.checkOwner(jid, this._self.owner, fromMe);
    }
    getPushName(jid = this._sender.jid) {
        return helper.getPushName(jid, this._db);
    }
    getId(jid = this._sender.jid) {
        return helper.getId(jid);
    }
    getDb(collection, jid = this._sender.jid) {
        return helper.getDb(this._db.getCollection(collection), jid);
    }
    async downloadMedia() {
        return await this.msg.media.download() || await this.quoted?.msg.media.download();
    }
    async uploadMedia() {
        return await this.msg.media.upload() || await this.quoted?.msg.media.upload();
    }
}

class Client {
    constructor(opts = {}) {
        this.authDir = opts.auth?.dir || "./auth";
        this.phoneNumber = opts.auth?.phoneNumber || null;
        this.usePairingCode = opts.auth?.usePairingCode || false;
        this.customPairingCode = opts.auth?.customPairingCode || null;

        this.browser = opts.connection?.browser || null;
        this.WAVersion = opts.connection?.version || null;
        this.alwaysOnline = opts.connection?.alwaysOnline || false;
        this.selfReply = opts.connection?.selfReply || false;
        this.loggerLevel = opts.connection?.loggerLevel || "silent";

        this.autoRead = opts.messaging?.autoRead || false;
        this.prefix = opts.messaging?.prefix || /^[°•π÷×¶∆£¢€¥®™+✓_=|\/~!?@#%^&.©^]/i;
        if (Array.isArray(this.prefix)) this.prefix = this.prefix.sort((a, b) => (a === "" ? 1 : b === "" ? -1 : 0));

        this.databaseDir = opts.database?.dir || "./database";
        this.databaseDefaults = opts.database?.defaults || {};
        this.owner = opts.owner || [];

        this.ev = new EventEmitter();
        this.cmd = new Map();
        this.cmdIndex = new Map();
        this._cmdCandidates = [];
        this._cmdCandidatesDirty = true;
        this.hearsMap = new Map();
        this.middlewares = [];
        this.cooldown = new Baileys.TTLCache({
            stdTTL: 60,
            checkperiod: 10,
            maxKeys: 5000
        });
        this.messageIdCache = new Baileys.TTLCache({
            stdTTL: 24 * 60 * 60,
            maxKeys: 5000
        });
        this.logger = pino({
            level: this.loggerLevel
        });

        this.db = new SimplDB({
            collectionsFolder: this.databaseDir,
            tabSize: 2
        });
        for (const name of ["bot", "users", "groups"]) {
            if (!this.db.getCollection(name)) this.db.createCollection(name, this.databaseDefaults[name] || {});
        }

        this.reconnectAttempts = 0;
        this.maxReconnectDelay = 30000;
        this.isShuttingDown = false;
        this.isReconnecting = false;
    }

    _normalizeAliases(aliases) {
        return Array.isArray(aliases) ? aliases : (aliases ? [aliases] : []);
    }

    _shouldIgnore(message) {
        if (!message?.message || message.message?.protocolMessage || message.messageStubType) return true;
        const remoteJid = message.key?.remoteJid;
        if (!remoteJid || Baileys.isJidStatusBroadcast(remoteJid) || Baileys.isJidNewsletter(remoteJid)) return true;
        const msgTimestamp = Number(message.messageTimestamp);
        if (msgTimestamp && (Math.floor(Date.now() / 1000) - msgTimestamp) > 60) return true;
        if (message.key.fromMe && /^3EB0[0-9A-F]{9,16}$/i.test(message.key.id)) return true;
        if (this.messageIdCache.get(message.key.id)) return true;
        this.messageIdCache.set(message.key.id, true);
        return false;
    }

    async _getSender(key) {
        if (key.fromMe) {
            const user = this.core?.user;
            return {
                jid: Baileys.jidNormalizedUser(user?.lid),
                phoneNumber: Baileys.jidNormalizedUser(user?.id)
            };
        }
        const jids = [key.participant, key.participantAlt, key.remoteJid, key.remoteJidAlt].filter(Boolean).map(Baileys.jidNormalizedUser);
        let jid = jids.find(Baileys.isLidUser);
        let phoneNumber = jids.find(Baileys.isPnUser);
        if (!jid || !phoneNumber) {
            const result = await this.core.findUserId(jid || phoneNumber);
            jid ||= result.lid;
            phoneNumber ||= result.phoneNumber;
        }
        return {
            jid,
            phoneNumber
        };
    }

    _syncSenderDb(jid, pushName) {
        const senderDb = helper.getDb(this.db.getCollection("users"), jid);
        if (!senderDb) return null;
        let dirty = false;
        if (pushName && senderDb.pushName !== pushName) {
            senderDb.pushName = pushName;
            dirty = true;
        }
        if (senderDb.premium && senderDb.premiumExpiration != null && Date.now() >= senderDb.premiumExpiration) {
            senderDb.premium = false;
            senderDb.premiumExpiration = null;
            dirty = true;
        }
        if (dirty) senderDb.save();
        return senderDb;
    }

    checkCooldown(command, remoteJid, senderJid, ms) {
        if (!ms || ms <= 0) return false;
        const key = `cooldown_${command}_${remoteJid}_${senderJid}`;
        const expiresAt = this.cooldown.get(key);
        if (expiresAt && Number(expiresAt) > Date.now()) return true;
        this.cooldown.set(key, Date.now() + ms, Math.ceil(ms / 1000) + 1);
        return false;
    }

    _onConnectionUpdate = async ({
        connection,
        lastDisconnect,
        qr
    }) => {
        if (qr) {
            logger.info("Scan the QR code below:");
            qrcode.generate(qr, {
                small: true
            });
        }
        if (connection === "close") {
            if (this.isShuttingDown || this.isReconnecting) return;
            const statusCode = lastDisconnect?.error?.output?.statusCode;
            const reason = lastDisconnect?.error?.message || "Unknown reason";
            logger.warn(`Connection closed (${statusCode || "no-code"}): ${reason}`);
            this.isReconnecting = true;
            this.reconnectAttempts += 1;
            const delayMs = Math.min(2000 * Math.pow(1.5, this.reconnectAttempts - 1), this.maxReconnectDelay);
            logger.info(`Reconnecting in ${(delayMs / 1000).toFixed(1)}s (Attempt #${this.reconnectAttempts})...`);
            if (this.core?.ev) this.core.ev.removeAllListeners();
            if (this.core?.ws) this.core.ws.removeAllListeners();
            try {
                this.core?.end?.();
            } catch {}
            await Baileys.delay(delayMs);
            try {
                await this.launch();
            } catch (err) {
                logger.error(`Reconnect failed: ${util.format(err)}`);
            } finally {
                this.isReconnecting = false;
            }
        } else if (connection === "open") {
            this.isReconnecting = false;
            this.reconnectAttempts = 0;
            this.readyAt ||= Date.now();
            this.ev.emit("ClientReady", this.core);
        }
    };

    _onMessagesUpsert = async (event) => {
        if (event.type !== "notify") return;
        for (const message of event.messages) {
            if (this._shouldIgnore(message)) continue;
            const sender = await this._getSender(message.key);
            if (!sender.jid && !sender.phoneNumber) continue;
            this._syncSenderDb(sender.jid, message.pushName);
            const body = helper.getBodyFromMsg(message);
            const m = {
                ...message,
                body
            };
            const senderObj = {
                ...sender,
                pushName: message.pushName
            };
            const state = {
                senderSynced: true
            };
            const ctx = new Ctx({
                used: {
                    upsert: body
                },
                args: [],
                self: this,
                m,
                sender: senderObj,
                state,
                client: this.core
            });
            this.ev.emit("MessagesUpsert", ctx);
            if (this.autoRead && ctx.access.modeAllowed) {
                const mode = ctx.access.botDb?.mode;
                const shouldRead = mode === "public" || (mode === "group" && ctx.access.isGroup) || (mode === "private" && ctx.access.isPrivate);
                if (shouldRead) await this.core.readMessages([message.key]);
            }
            if (this._onCommand)
                await this._onCommand({
                    self: this,
                    m,
                    sender: senderObj,
                    state
                });
        }
    };

    _onGroupParticipants = (event) => {
        if (!["add", "leave", "remove"].includes(event.action)) return;
        const eventName = event.action === "add" ? "UserJoin" : "UserLeave";
        for (const participant of event.participants)
            this.ev.emit(eventName, {
                id: event.id,
                author: {
                    id: event.author,
                    phoneNumber: event.authorPn,
                    username: event.authorUsername
                },
                participant
            });
    };

    _setupEvent() {
        this.core.ev.on("connection.update", this._onConnectionUpdate);
        this.core.ev.on("creds.update", this.saveCreds);
        this.core.ev.on("messages.upsert", this._onMessagesUpsert);
        this.core.ev.on("group-participants.update", this._onGroupParticipants);
        for (const type of ["passkey_prologue_request", "crsc_continuation"])
            this.core.ws.on(`CB:notification,type:${type}`, async (node) => {
                await this.core.sendNode({
                    tag: "ack",
                    attrs: {
                        id: node.attrs.id,
                        class: "notification",
                        to: node.attrs.from,
                        type: node.attrs.type
                    }
                });
            });
    }

    use(fn) {
        this.middlewares.push(fn);
    }

    async _runMiddlewares(ctx, index = 0) {
        if (index >= this.middlewares.length) return true;
        let shouldContinue = false;
        let nextCalled = false;
        await this.middlewares[index](ctx, async () => {
            if (nextCalled) throw new Error("next() called multiple times in middleware");
            nextCalled = true;
            shouldContinue = await this._runMiddlewares(ctx, index + 1);
        });
        return nextCalled && shouldContinue;
    }

    registerCommand(cmd) {
        if (cmd.type === "hears") return this.hearsMap.set(cmd.name, cmd);
        this.cmd.set(cmd.name, cmd);
        this.cmdIndex.set(cmd.name.toLowerCase(), cmd);
        for (const alias of this._normalizeAliases(cmd.aliases)) this.cmdIndex.set(String(alias).toLowerCase(), cmd);
        this._cmdCandidatesDirty = true;
    }

    getCommand(name) {
        return name ? this.cmdIndex.get(name.toLowerCase()) || null : null;
    }

    getCommandCandidates() {
        if (this._cmdCandidatesDirty) {
            this._cmdCandidates = Array.from(this.cmd.values()).flatMap(c => [c.name, ...this._normalizeAliases(c.aliases)]);
            this._cmdCandidatesDirty = false;
        }
        return this._cmdCandidates;
    }

    command(opts, code) {
        this.registerCommand(typeof opts === "string" ? {
            type: "command",
            name: opts,
            code
        } : {
            type: "command",
            ...opts
        });
    }

    hears(query, callback) {
        this.hearsMap.set(query, {
            name: query,
            code: callback
        });
    }

    get api() {
        return helper.api;
    }
    get format() {
        return format;
    }
    get helper() {
        return helper;
    }
    get list() {
        return format.list;
    }

    checkOwner(jid = Baileys.PSA_WID, fromMe = false) {
        return helper.checkOwner(jid, this.owner, fromMe);
    }
    getPushName(jid = Baileys.PSA_WID) {
        return helper.getPushName(jid, this.db);
    }
    getId(jid = Baileys.PSA_WID) {
        return helper.getId(jid);
    }
    getDb(collection, jid = Baileys.PSA_WID) {
        return helper.getDb(this.db.getCollection(collection), jid);
    }

    async forceCommand(jid, command, text = "", sender) {
        if (!this._onCommand) return;
        const activePrefix = helper.getDb(this.db.getCollection("bot"))?.lastPrefix || "/";
        const body = text ? `${activePrefix}${command} ${text}` : `${activePrefix}${command}`;
        const fakeMsg = {
            key: {
                remoteJid: jid,
                fromMe: Baileys.areJidsSameUser(sender.jid, this.core?.user?.lid),
                id: Baileys.generateMessageIDV2(),
                ...(jid !== sender.jid && {
                    participant: sender.jid,
                    ...(sender.phoneNumber && {
                        participantAlt: sender.phoneNumber
                    })
                })
            },
            message: {
                conversation: body
            },
            body,
            pushName: sender.pushName
        };
        await this._onCommand({
            self: this,
            m: fakeMsg,
            sender,
            state: {}
        });
    }

    async launch() {
        const {
            state,
            saveCreds
        } = await Baileys.useMultiFileAuthState(this.authDir);
        this.state = state;
        this.saveCreds = saveCreds;

        this.core = Baileys.default({
            auth: this.state,
            logger: this.logger,
            ...(this.WAVersion && {
                version: this.WAVersion
            }),
            browser: this.browser,
            markOnlineOnConnect: this.alwaysOnline,
            syncFullHistory: false,
            shouldSyncHistoryMessage: () => false,
            emitOwnEvents: this.selfReply,
            generateHighQualityLinkPreview: true
        });

        if (this.usePairingCode && !this.core.authState.creds.registered) {
            if (!this.phoneNumber) throw new Error("phoneNumber required for pairing code");
            this.phoneNumber = this.phoneNumber.replace(/[^0-9]/g, "");
            if (!this.phoneNumber.length) throw new Error("Invalid phoneNumber");
            await Baileys.delay(3000);
            const code = await this.core.requestPairingCode(this.phoneNumber, this.customPairingCode);
            logger.info(`Pairing Code: ${code}`);
        }

        if (!fs.existsSync(this.databaseDir))
            fs.mkdirSync(this.databaseDir, {
                recursive: true
            });
        this._setupEvent();
        this.sendMessage = this._createSendMessage.bind(this);
        return this;
    }

    async _createSendMessage(jid, content, options = {}) {
        if (typeof content === "string")
            content = {
                text: content
            };
        content = await this._processAlbum(content);
        content = this._processContacts(content);
        content = await this._processSticker(content, options);
        content = await this._processStickerPack(content, options);
        if (Baileys.isPnUser(jid) || Baileys.isLidUser(jid)) content.ai = true;
        return await this.core.sendMessage(jid, content, options);
    }

    async _processAlbum(content) {
        if (!content?.album || !content.album.length) return content;
        if (content.album.length === 1) {
            const {
                album,
                ...rest
            } = content;
            return {
                ...rest,
                ...album[0]
            };
        }
        const album = content.album.map((item, idx) => idx === 0 && content.album.every(a => !a.caption) && content.caption ? {
            ...item,
            caption: content.caption
        } : item);
        return {
            album
        };
    }

    _processContacts(content) {
        if (!content?.contacts) return content;
        const contacts = Array.isArray(content.contacts) ? content.contacts : content.contacts?.contacts || [content.contacts];
        const parsed = contacts.map(c => {
            if (c.vcard) return c;
            if (!c.number) return null;
            const clean = c.number.toString().replace(/\s/g, "");
            return {
                displayName: c.displayName || "nirwabot",
                vcard: vCard.generate({
                    version: [{
                        value: "3.0"
                    }],
                    fn: [{
                        value: c.displayName || "nirwabot"
                    }],
                    org: [{
                        value: [c.org || ""]
                    }],
                    tel: [{
                        value: `+${clean}`,
                        meta: {
                            type: ["CELL", "VOICE"],
                            waid: [clean]
                        }
                    }]
                })
            };
        }).filter(Boolean);
        if (!parsed.length) return content;
        return {
            contacts: {
                displayName: (!Array.isArray(content.contacts) && content.contacts?.displayName) || "nirwabot",
                contacts: parsed
            }
        };
    }

    async _processSticker(content, options) {
        if (!content?.sticker) return content;
        const buffer = Buffer.isBuffer(content.sticker) ? content.sticker : content.sticker?.url;
        if (!buffer) return content;
        const {
            background,
            pack = config.sticker.packname,
            author = config.sticker.author,
            type = WASF.StickerTypes.FULL,
            categories = ["🌕"],
            id = Date.now().toString(),
            quality = 50,
            ...rest
        } = options;
        return {
            sticker: await new WASF.Sticker(buffer, {
                pack,
                author,
                type,
                categories,
                id,
                quality,
                background
            }).build(),
            ...rest
        };
    }

    async _processStickerPack(content, options) {
        if (!content?.stickerPack) return content;
        const {
            stickers,
            name = "Sticker Pack",
            publisher = config.bot.name,
            description = "",
            cover,
            ...rest
        } = content.stickerPack;
        if (!Array.isArray(stickers) || !stickers.length) return content;
        const processed = await Promise.all(stickers.map(async (sticker, index) => ({
            data: await new WASF.Sticker(sticker.data, {
                pack: options.pack || config.sticker.packname,
                author: options.author || config.sticker.author,
                type: options.type || WASF.StickerTypes.FULL,
                categories: options.categories || ["🌕"],
                id: sticker.id || `${Date.now()}-${index}`,
                quality: options.quality || 50,
                ...sticker
            }).build(),
            emojis: sticker.emojis || ["🌕"]
        })));
        return {
            name,
            publisher,
            description,
            cover: cover || processed[0].data,
            stickers: processed.map(s => ({
                data: s.data,
                emojis: s.emojis
            })),
            ...rest
        };
    }
}

module.exports = {
    Client,
    Ctx
};