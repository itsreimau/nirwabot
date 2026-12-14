module.exports = {
    name: "setdescription",
    aliases: ["setdesc"],
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    code: async (ctx) => {
        const input = await ctx.requireText("by itsreimau");
        if (!input) return;
        await ctx.group().updateDescription(input);
        await ctx.reply(ctx.format.info("Deskripsi grup diubah."));
    }
};