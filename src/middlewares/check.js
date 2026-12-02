const logger = require("../utils/logger");

module.exports = (bot) => {
    bot.use(async (ctx, next) => {
        const isGroup = ctx.isGroup();
        const isPrivate = ctx.isPrivate();

        const senderJid = ctx.sender.jid;
        const senderName = ctx.sender.pushName;
        const groupJid = isGroup ? ctx.id : null;
        const isOwner = ctx.sender.isOwner();

        const botDb = ctx.db.bot;
        const senderDb = ctx.db.user;

        const mode = ctx.helper.isModeAllowed(botDb.mode, {
            isOwner,
            isPremium: senderDb.premium,
            isGroup,
            isPrivate
        });
        if (!mode) return;

        if (isGroup) {
            const groupDb = ctx.db.group;
            if (groupDb.mutebot && !isOwner && !(ctx.used.command === "unmute" && ctx.args[0]?.toLowerCase() === "bot") && !await ctx.group().isSenderAdmin()) return;
            const muteList = groupDb.mute || [];
            if (muteList.some(mute => ctx.helper.areJidsSameUser(mute.id, senderJid))) return;
        }

        if (ctx.used.prefix !== "force" && !ctx.msg.key.fromMe) {
            if (isGroup) {
                const groupName = await ctx.group().name();
                logger.trace(`Incoming command: ${ctx.used.command}, from group: ${groupName} (${groupJid}), by: ${senderName} (${senderJid})`);
            } else if (isPrivate) {
                logger.trace(`Incoming command: ${ctx.used.command}, from: ${senderName} (${senderJid})`);
            }
        }

        await next();
    });
};