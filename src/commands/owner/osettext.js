const validKeys = ["donate", "price", "qris"];

module.exports = {
    name: "osettext",
    aliases: ["osettxt"],
    category: "owner",
    permissions: {
        owner: true
    },
    code: async (ctx) => {
        await ctx.helper.handleSetText(ctx, {
            db: ctx.db.bot,
            validKeys,
            listType: "osettext",
            example: ctx.helper.getRandomElement(["qris https://files.catbox.moe/es2p23.jpeg", "qris delete"])
        });
    }
};