const { Cooldown } = require("../lib");
const config = require("../runtime/config");

const day = 24 * 60 * 60 * 1000;

module.exports = (bot) => {
    bot.use(async (ctx, next) => {
        const {
            system
        } = config;
        const isGroup = ctx.isGroup();
        const isPrivate = ctx.isPrivate();
        const isOwner = ctx.sender.isOwner();
        const isAdmin = isGroup ? await ctx.group().isSenderAdmin() : false;

        const senderDb = ctx.db.user;
        const groupDb = ctx.db.group;
        const isPremium = Boolean(senderDb.premium);
        const isPrivileged = isOwner || isPremium;

        const command = [...ctx.bot.cmd.values()].find(c => [c.name, ...(c.aliases || [])].includes(ctx.used.command));
        if (!command) return;
        const perms = command.permissions || {};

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
            sewa: {
                text: "Harga Sewa",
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
            if (lastSent && (now - lastSent) <= day) return await ctx.replyReact(reaction);

            if (system.autoTypingOnCmd) await ctx.simulateTyping();
            senderDb.lastSentMsg[key] = now;
            senderDb.save();
            return await ctx.reply({
                text: ctx.format.info(`${msg} (berikutnya: reaksi ${ctx.format.inlineCode(reaction)})`),
                buttons: btns
            });
        };

        if (senderDb.banned && ctx.used.command !== "owner") return deny("banned", config.msg.banned, "🚫", [buttons.owner]);
        if (perms.owner && !isOwner) return deny("owner", config.msg.owner, "👑");
        if (perms.group && isPrivate) return deny("group", config.msg.group, "👥");
        if (perms.private && isGroup) return deny("private", config.msg.private, "📩");
        if (perms.admin && isGroup && !isOwner && !isAdmin) return deny("admin", config.msg.admin, "🛡️");
        if (perms.botAdmin && isGroup && !await ctx.group(ctx.id, !system.selfReply).isBotAdmin()) return deny("botAdmin", config.msg.botAdmin, "🤖");
        if (perms.premium && !isPrivileged) return deny("premium", config.msg.premium, "💎", [buttons.premium, buttons.owner]);
        if (perms.restrict && system.restrict) return deny("restrict", config.msg.restrict, "🚫");

        if (system.requireBotGroupMembership && !isPrivileged && ctx.used.command !== "botgroup" && config.bot.groupJid) {
            const now = Date.now();
            const membership = senderDb.botGroupMembership || {};
            const ttl = membership.isMember ? day : 2 * 60 * 1000;
            let isMember = Boolean(membership.isMember);
            if (now - (membership.timestamp || 0) > ttl) {
                isMember = await ctx.group(config.bot.groupJid).isMemberExist(ctx.sender.jid);
                senderDb.botGroupMembership = {
                    isMember,
                    timestamp: now
                };
                senderDb.save();
            }
            if (!isMember) return deny("requireBotGroupMembership", config.msg.botGroupMembership, "🚫", [buttons.botGroup]);
        }

        const isInfoCommand = ["price", "owner"].includes(ctx.used.command);
        if (system.requireGroupSewa && isGroup && !isOwner && !isInfoCommand && !groupDb.sewa) return deny("requireGroupSewa", config.msg.groupSewa, "🔒", [buttons.sewa, buttons.owner]);
        if (system.privatePremiumOnly && isPrivate && !isPrivileged && !isInfoCommand) return deny("privatePremiumOnly", config.msg.privatePremiumOnly, "💎", [buttons.premium, buttons.owner]);
        if (ctx.helper.isNightRestricted(isOwner, senderDb.premium)) return deny("unavailableAtNight", config.msg.unavailableAtNight, "😴");
        if (!isPrivileged && new Cooldown(ctx, system.cooldown).onCooldown) return deny("cooldown", config.msg.cooldown, "💤");

        if (system.autoTypingOnCmd) await ctx.simulateTyping();
        await next();
    });
};