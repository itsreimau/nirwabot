module.exports = {
    name: "removebackground",
    aliases: ["removebg"],
    category: "tool",
    useAxios: true,
    code: async (ctx) => {
        if (!await ctx.requireMedia(["image"])) return;
        const uploadUrl = await ctx.uploadMedia();
        const result = ctx.api.createUrl("nexray", "/tools/removebg", {
            url: uploadUrl
        });
        await ctx.reply({
            image: {
                url: result
            }
        });
    }
};