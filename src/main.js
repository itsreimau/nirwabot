const { Client, CommandHandler } = require("./lib");
const Events = require("./events");
const Middlewares = require("./middlewares");
const config = require("./runtime/config");
const logger = require("./utils/logger");
const path = require("node:path");
const util = require("node:util");

const {
    bot: botConfig,
    system
} = config;
const directory = {
    auth: path.resolve(__dirname, "..", "state"),
    database: path.resolve(__dirname, "..", "database"),
    command: path.resolve(__dirname, "commands")
};

logger.debug("Connecting...");

const parsePrefix = function(prefix) {
    if (typeof prefix !== "string") return prefix;
    const match = prefix.match(/(\/?)(.+)\1([a-z]*)/i);
    if (!match) return prefix;
    const validFlags = Array.from(new Set(match[3])).filter(flag => "gimsuy".includes(flag)).join("");
    try {
        return new RegExp(match[2], validFlags);
    } catch {
        return prefix;
    }
};

const bot = new Client({
    auth: {
        dir: directory.auth,
        phoneNumber: botConfig.phoneNumber,
        usePairingCode: system.usePairingCode,
        customPairingCode: system.customPairingCode,
        useStore: system.useStore
    },
    connection: {
        version: system?.WAVersion,
        alwaysOnline: system.alwaysOnline,
        selfReply: system.selfReply,
        loggerLevel: system?.loggerLevel
    },
    messaging: {
        autoRead: system.autoRead,
        prefix: parsePrefix(botConfig?.prefix)
    },
    database: {
        dir: directory.database,
        defaults: {
            users: {
                pushName: "Unknown",
                ticket: 3,
                score: 0,
                premium: false,
                premiumExpiration: null,
                banned: false,
                afk: {},
                lastClaim: 0,
                sessionId: {},
                lastSentMsg: {},
                botGroupMembership: {},
                autodownload: false
            },
            groups: {
                members: [],
                mute: [],
                warnings: [],
                maxwarnings: 3,
                mutebot: false,
                option: {},
                text: {},
                sewa: false,
                sewaExpiration: null,
                lastTopResetMonth: null
            },
            bot: {
                mode: "public",
                restart: {},
                text: {},
                blacklistBroadcast: [],
                lastPrefix: "/"
            }
        }
    },
    owner: [...config.owner.id, ...config.owner.co.flatMap(co => co.id)].filter(Boolean)
});

Events(bot);
Middlewares(bot);

const cmd = new CommandHandler(bot, directory.command);
cmd.load();

bot.launch().catch(error => logger.error(`Launch error: ${util.format(error)}`));

const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    bot.isShuttingDown = true;
    if (bot.activityFlushInterval) clearInterval(bot.activityFlushInterval);
    if (bot.flushActivity) bot.flushActivity();
    if (bot.storeSaveInterval) clearInterval(bot.storeSaveInterval);
    if (bot.storeCleanupInterval) clearInterval(bot.storeCleanupInterval);
    if (bot.useStore && bot.store) {
        try {
            bot.store.writeToFile(bot.storePath);
        } catch {}
    }
    try {
        bot.core?.end?.();
    } catch {}
    process.exit(0);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));