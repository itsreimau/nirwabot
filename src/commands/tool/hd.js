const config = require("../../config");

module.exports = [{
    name: "hd",
    category: "tool",
    useAxios: true,
    code: async (ctx) => {
        if (!await ctx.requireMedia(["image"])) return;
        const uploadUrl = await ctx.uploadMedia();
        if (!uploadUrl) return await ctx.reply(ctx.format.info(config.msg.error));
        const result = ctx.api.createUrl("andre", "/api", {
            endpoint: "hdphoto",
            imageUrl: uploadUrl
        });
        await ctx.reply({
            image: {
                url: result
            }
        });
    }
}, {
    name: "hdvideo",
    aliases: ["hdvid"],
    category: "tool",
    useAxios: true,
    permissions: {
        premium: true
    },
    code: async (ctx) => {
        if (!await ctx.requireMedia(["video"])) return;
        const uploadUrl = await ctx.uploadMedia();
        if (!uploadUrl) return await ctx.reply(ctx.format.info(config.msg.error));
        const apiUrl = ctx.api.createUrl("nexray", "/tools/v1/hdvideo", {
            url: uploadUrl
        });
        const result = (await ctx.request.get(apiUrl)).data?.result;
        if (!result) return await ctx.reply(ctx.format.info(config.msg.notFound));
        await ctx.reply({
            video: {
                url: result
            }
        });
    }
}];