const config = require("../../config");

module.exports = {
    name: "ocr",
    category: "tool",
    useAxios: true,
    code: async (ctx) => {
        if (!await ctx.requireMedia(["image"])) return;
        const uploadUrl = await ctx.uploadMedia();
        if (!uploadUrl) return await ctx.reply(ctx.format.info(config.msg.error));
        const apiUrl = ctx.api.createUrl("nexray", "/tools/ocr", {
            url: uploadUrl
        });
        const result = (await ctx.request.get(apiUrl)).data?.result?.text;
        await ctx.reply(result || ctx.format.info(config.msg.notFound));
    }
};