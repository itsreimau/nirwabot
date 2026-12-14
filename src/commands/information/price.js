const config = require("../../config");

module.exports = {
    name: "price",
    aliases: ["belibot", "harga"],
    category: "information",
    code: async (ctx) => {
        const customText = ctx.db.bot.text?.price;
        const text = customText ? ctx.helper.applyBotTemplate(ctx, customText) : ctx.format.info("Bot ini tidak punya harga.");
        await ctx.reply({
            text,
            mentions: [ctx.sender.jid]
        });
    }
};