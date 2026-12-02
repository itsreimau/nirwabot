module.exports = {
    name: "setbotname",
    aliases: ["setnamebot"],
    category: "owner",
    permissions: {
        owner: true
    },
    code: async (ctx) => {
        const input = await ctx.requireText("nirwabot", {
            allowQuoted: false
        });
        if (!input) return;

        await ctx.core.updateProfileName(input);
        await ctx.reply(ctx.format.info("Nama bot diubah."));
    }
};