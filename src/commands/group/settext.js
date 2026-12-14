const validKeys = ["goodbye", "intro", "welcome"];

module.exports = {
    name: "settext",
    aliases: ["settxt"],
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    code: async (ctx) => {
        await ctx.helper.handleSetText(ctx, {
            db: ctx.db.group,
            validKeys,
            listType: "settext",
            example: ctx.helper.getRandomElement(["welcome Selamat datang di grup!", "welcome delete"])
        });
    }
};