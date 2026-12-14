module.exports = {
    name: "tovideo",
    aliases: ["tomp4", "tovid"],
    category: "converter",
    useAxios: true,
    code: async (ctx) => {
        const result = await ctx.helper.convertWebp(ctx, "mp4");
        if (!result) return;
        await ctx.reply({
            video: {
                url: result
            }
        });
    }
};