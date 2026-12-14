module.exports = {
    name: "setname",
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    code: async (ctx) => {
        const input = await ctx.requireText("nirwabot", {
            allowQuoted: false
        });
        if (!input) return;

        await ctx.group().updateSubject(input);
        await ctx.reply(ctx.format.info("Nama grup diubah."));
    }
};