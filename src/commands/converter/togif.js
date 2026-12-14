module.exports = {
    name: "togif",
    category: "converter",
    useAxios: true,
    code: async (ctx) => {
        const result = await ctx.helper.convertWebp(ctx, "gif");
        if (!result) return;
        await ctx.reply({
            video: {
                url: result
            },
            gifPlayback: true
        });
    }
};