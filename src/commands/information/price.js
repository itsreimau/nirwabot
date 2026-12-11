const config = require("../../../runtime/config");

module.exports = {
    name: "price",
    aliases: ["belibot", "harga", "sewa", "sewabot"],
    category: "information",
    code: async (ctx) => {
        const customText = ctx.db.bot.text?.price;
        const text = customText ? ctx.helper.applyTemplate(customText, {
            tag: `@${ctx.getId(ctx.sender.jid)}`,
            name: config.bot.name,
            prefix: ctx.used.prefix,
            command: ctx.used.command,
            footer: config.msg.footer,
            readmore: "\u200E".repeat(4001)
        }) : ctx.format.info("Bot ini tidak punya harga.");
        await ctx.reply({
            text,
            mentions: [ctx.sender.jid]
        });
    }
};