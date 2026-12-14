module.exports = {
    name: "toimage",
    aliases: ["toimg", "topng"],
    category: "converter",
    useAxios: true,
    code: async (ctx) => {
        const result = await ctx.helper.convertWebp(ctx, "png");
        if (!result) return;
        await ctx.reply({
            image: {
                url: result
            }
        });
    }
};