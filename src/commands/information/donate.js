const config = require("../../../runtime/config");

module.exports = {
    name: "donate",
    aliases: ["donasi", "support"],
    category: "information",
    code: async (ctx) => {
        const botText = ctx.db.bot.text;
        const qrisLink = botText?.qris;
        const customText = botText?.donate;
        if (!qrisLink && !customText) return await ctx.reply(ctx.format.info(config.msg.notFound));
        const text = ctx.helper.applyTemplate(customText, {
            tag: `@${ctx.getId(ctx.sender.jid)}`,
            name: config.bot.name,
            prefix: ctx.used.prefix,
            command: ctx.used.command,
            footer: config.msg.footer,
            readmore: "\u200E".repeat(4001)
        });
        if (qrisLink)
            await ctx.reply({
                image: {
                    url: qrisLink
                },
                caption: text || undefined,
                mentions: [ctx.sender.jid]
            });
        else
            await ctx.reply({
                text,
                mentions: [ctx.sender.jid]
            });
    }
};