const { Client } = require("./src/client");
const { logger } = require("./src/helper");
const cfonts = require("cfonts");
const pkg = require("./package.json");
const http = require("node:http");
const path = require("node:path");
const config = require("./src/config");
const util = require("node:util");
const registerEvents = require("./src/events/messages");
const { loadCommands } = require("./src/handler");

logger.info("Starting...");
cfonts.say(pkg.name, {
    colors: ["#00A1E0", "#00FFFF"],
    align: "center"
});
cfonts.say(`${pkg.description} - By ${pkg.author}`, {
    font: "console",
    colors: ["#E0F7FF"],
    align: "center"
});

let server = null;
if (config.system.useServer) {
    const port = config.system.port || 3000;
    server = http.createServer((_, res) => {
        res.writeHead(200, {
            "content-type": "text/plain; charset=utf-8"
        });
        res.end(`${pkg.name} berjalan di port ${port}`);
    });
    server.on("error", (error) => logger.error(`HTTP server error: ${error.message}`));
    server.listen(port, () => logger.info(`${pkg.name} runs on port ${port}`));
}

const parsePrefix = (prefix) => {
    if (typeof prefix !== "string") return prefix;
    const match = prefix.match(/^\/(.+)\/([a-z]*)$/i);
    if (!match) return prefix;
    const validFlags = Array.from(new Set(match[2])).filter(f => "gimsuy".includes(f)).join("");
    try {
        return new RegExp(match[1], validFlags);
    } catch {
        return prefix;
    }
};

logger.debug("Connecting...");

const bot = new Client({
    auth: {
        dir: path.resolve(__dirname, "state"),
        phoneNumber: config.bot.phoneNumber,
        usePairingCode: config.system.usePairingCode,
        customPairingCode: config.system.customPairingCode
    },
    connection: {
        version: config.system?.WAVersion,
        alwaysOnline: config.system.alwaysOnline,
        selfReply: config.system.selfReply,
        loggerLevel: config.system?.loggerLevel
    },
    messaging: {
        autoRead: config.system.autoRead,
        prefix: parsePrefix(config.bot?.prefix)
    },
    database: {
        dir: path.resolve(__dirname, "database"),
        defaults: {
            users: {
                pushName: "Unknown",
                premium: false,
                premiumExpiration: null,
                banned: false,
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

registerEvents(bot);
loadCommands(bot, path.resolve(__dirname, "src", "commands"));

bot.launch().catch(error => logger.error(`Launch error: ${util.format(error)}`));

const shutdown = (signal) => {
    if (bot.isShuttingDown) return;
    logger.info(`Received ${signal}, shutting down gracefully...`);
    bot.isShuttingDown = true;
    if (bot.activityFlushInterval) clearInterval(bot.activityFlushInterval);
    if (bot.flushActivity) bot.flushActivity();
    if (server) {
        try {
            server.close();
        } catch {}
    }
    try {
        bot.core?.end?.();
    } catch {}
    process.exit(0);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => logger.error(`Unhandled rejection: ${util.format(reason)}`));
process.on("uncaughtException", (error) => logger.error(`Uncaught exception: ${util.format(error)}`));