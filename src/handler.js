const Baileys = require("baileys");
const config = require("./config");
const helper = require("./helper");
const { Ctx } = require("./client");
const { globSync } = require("glob");
const util = require("node:util");

const {
    logger
} = helper;
const dayMs = 24 * 60 * 60 * 1000;

async function validateCommand(ctx, command) {
    const {
        system
    } = config;
    const {
        isGroup,
        isPrivate,
        isOwner,
        isPrivileged,
        senderDb,
        groupDb,
        modeAllowed,
        nightRestricted
    } = ctx.access;
    if (!modeAllowed) return false;

    const senderJid = ctx.sender.jid;
    const perms = command.permissions || {};
    const groupHelper = isGroup ? ctx.group() : null;
    const isAdmin = isGroup && !isOwner && (groupDb.mutebot || perms.admin) ? await groupHelper.isSenderAdmin() : false;

    if (isGroup) {
        if (groupDb.mutebot && !isOwner && !(ctx.used.command === "unmute" && ctx.args[0]?.toLowerCase() === "bot") && !isAdmin) return false;
        const muteList = ctx._state.activeMutes || groupDb.mute || [];
        if (muteList.some(mute => helper.areJidsSameUser(mute.id, senderJid))) return false;
    }

    if (ctx.used.prefix !== "force" && !ctx.msg.key.fromMe) {
        if (isGroup) {
            const groupName = await groupHelper.name();
            logger.trace(`Incoming command: ${ctx.used.command}, from group: ${groupName} (${ctx.id}), by: ${ctx.sender.pushName} (${senderJid})`);
        } else if (isPrivate) {
            logger.trace(`Incoming command: ${ctx.used.command}, from: ${ctx.sender.pushName} (${senderJid})`);
        }
    }

    const prefix = ctx.used.prefix;
    const buttons = {
        owner: {
            text: "Hubungi Owner",
            id: `${prefix}owner`
        },
        premium: {
            text: "Harga Premium",
            id: `${prefix}price`
        },
        botGroup: {
            text: "Grup Bot",
            id: `${prefix}botgroup`
        }
    };

    const deny = async (key, msg, reaction, btns) => {
        const now = Date.now();
        const lastSent = senderDb.lastSentMsg?.[key] || 0;
        if (lastSent && (now - lastSent) <= dayMs) {
            await ctx.replyReact(reaction);
            return false;
        }
        if (system.autoTypingOnCmd) await ctx.simulateTyping();
        senderDb.lastSentMsg[key] = now;
        senderDb.save();
        await ctx.reply({
            text: ctx.format.info(`${msg} (berikutnya: reaksi ${ctx.format.inlineCode(reaction)})`),
            buttons: btns
        });
        return false;
    };

    if (senderDb.banned && ctx.used.command !== "owner") return deny("banned", config.msg.banned, "🚫", [buttons.owner]);
    if (perms.owner && !isOwner) return deny("owner", config.msg.owner, "👑");
    if (perms.group && isPrivate) return deny("group", config.msg.group, "👥");
    if (perms.private && isGroup) return deny("private", config.msg.private, "📩");
    if (perms.admin && isGroup && !isOwner && !isAdmin) return deny("admin", config.msg.admin, "🛡️");
    if (perms.botAdmin && isGroup && !await groupHelper.isBotAdmin()) return deny("botAdmin", config.msg.botAdmin, "🤖");
    if (perms.premium && !isPrivileged) return deny("premium", config.msg.premium, "💎", [buttons.premium, buttons.owner]);
    if (perms.restrict && system.restrict) return deny("restrict", config.msg.restrict, "🚫");

    if (system.requireBotGroupMembership && !isPrivileged && ctx.used.command !== "botgroup" && config.bot.groupJid) {
        const now = Date.now();
        const membership = senderDb.botGroupMembership || {};
        const ttl = membership.isMember ? dayMs : 2 * 60 * 1000;
        let isMember = Boolean(membership.isMember);
        if (now - (membership.timestamp || 0) > ttl) {
            isMember = await ctx.group(config.bot.groupJid).isMemberExist(senderJid);
            senderDb.botGroupMembership = {
                isMember,
                timestamp: now
            };
            senderDb.save();
        }
        if (!isMember) return deny("requireBotGroupMembership", config.msg.botGroupMembership, "🚫", [buttons.botGroup]);
    }

    const isInfoCommand = ["price", "owner"].includes(ctx.used.command);
    if (system.privatePremiumOnly && isPrivate && !isPrivileged && !isInfoCommand) return deny("privatePremiumOnly", config.msg.privatePremiumOnly, "💎", [buttons.premium, buttons.owner]);
    if (nightRestricted) return deny("unavailableAtNight", config.msg.unavailableAtNight, "😴");
    if (!isPrivileged && ctx.bot.checkCooldown(ctx.used.command, ctx.id, senderJid, system.cooldown)) return deny("cooldown", config.msg.cooldown, "💤");

    if (system.autoTypingOnCmd) await ctx.simulateTyping();
    return true;
}

async function runCommand({
    self,
    m,
    sender,
    state
}) {
    if (!m?.body || Baileys.isJidStatusBroadcast(m.key.remoteJid) || Baileys.isJidNewsletter(m.key.remoteJid)) return;

    const hears = Array.from(self.hearsMap.values()).filter(hear => hear.name === m.body || hear.name === m.messageType || (hear.name instanceof RegExp && hear.name.test(m.body)) || (Array.isArray(hear.name) && hear.name.includes(m.body)));
    if (hears.length) {
        const ctx = new Ctx({
            used: {
                hears: m.body
            },
            args: [],
            text: "",
            self,
            m,
            sender,
            state,
            client: self.core
        });
        for (const hear of hears) {
            try {
                await hear.code(ctx);
            } catch (error) {
                await helper.reportError(ctx, error, Boolean(hear.useAxios), Boolean(hear.silentError));
            }
        }
        return;
    }

    const parsed = helper.parseCommand(self.prefix, m.body);
    if (!parsed.commandName) return;

    const command = self.getCommand(parsed.commandName);
    if (!command) return;

    const ctx = new Ctx({
        used: {
            prefix: parsed.selectedPrefix,
            command: parsed.commandName
        },
        args: parsed.args,
        text: parsed.text,
        self,
        m,
        sender,
        state,
        client: self.core
    });

    try {
        if (self.middlewares.length && !await self._runMiddlewares(ctx)) return;
        if (!await validateCommand(ctx, command)) return;
        await command.code(ctx);
    } catch (error) {
        await helper.reportError(ctx, error, Boolean(command.useAxios), Boolean(command.silentError));
    } finally {
        await self.core.sendPresenceUpdate("paused", ctx.id).catch(() => {});
    }
}

function loadCommands(bot, commandsDir, isShowLog = true) {
    bot._onCommand = runCommand;
    if (isShowLog) logger.group("Command Handler");
    const files = globSync("**/*.js", {
        cwd: commandsDir,
        nodir: true,
        absolute: true
    }).sort((a, b) => a.localeCompare(b));
    for (const file of files) {
        try {
            const mod = require(file);
            const list = (Array.isArray(mod) ? mod : [mod]).filter(c => c && typeof c === "object" && c.name && typeof c.code === "function" && (!c.type || c.type === "command" || c.type === "hears")).map(c => ({
                type: "command",
                ...c
            }));
            for (const cmd of list) {
                bot.registerCommand(cmd);
                if (isShowLog) logger.success(`Loaded ${cmd.type === "hears" ? "Hears" : "Command"} - ${cmd.name}`);
            }
        } catch (error) {
            if (isShowLog) logger.warn(`Failed to load ${file}: ${util.format(error)}`);
        }
    }
    if (isShowLog) logger.groupEnd();
}

module.exports = {
    loadCommands,
    runCommand
};