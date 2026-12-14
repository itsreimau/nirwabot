const config = require("../../config");

module.exports = {
    name: "donate",
    aliases: ["donasi", "support"],
    category: "information",
    code: async (ctx) => {
        const botText = ctx.db.bot.text;
        const qrisLink = botText?.qris;
        const customText = botText?.donate;
        if (!qrisLink && !customText) return await ctx.reply(ctx.format.info(config.msg.notFound));
        const text = ctx.helper.applyBotTemplate(ctx, customText);
        if (qrisLink)
            await ctx.reply({
                image: {
                    url: qrisLink
                },
                caption: text || undefined,
                mentions: text ? [ctx.sender.jid] : undefined
            });
        else
            await ctx.reply({
                text,
                mentions: [ctx.sender.jid]
            });
    }
};