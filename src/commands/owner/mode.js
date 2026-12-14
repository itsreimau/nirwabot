const validModes = ["premium", "group", "private", "public", "self"];

module.exports = {
    name: "mode",
    aliases: ["m"],
    category: "owner",
    permissions: {
        owner: true
    },
    code: async (ctx) => {
        const input = await ctx.requireText("self", {
            allowQuoted: false,
            notes: [
                `Ketik: ${ctx.format.inlineCode(`${ctx.used.prefix + ctx.used.command} list`)} untuk daftar`
            ]
        });
        if (!input) return;
        if (input.toLowerCase() === "list") return await ctx.reply(await ctx.list.get(ctx, "mode"));

        const mode = input.toLowerCase();
        if (!validModes.includes(mode)) return await ctx.reply(ctx.format.info(`Mode "${input}" tidak valid.`));
        const botDb = ctx.db.bot;
        botDb.mode = mode;
        botDb.save();
        await ctx.reply(ctx.format.info(`Mode diubah ke ${input}.`));
    }
};