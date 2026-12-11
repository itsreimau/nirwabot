module.exports = {
    name: "ocr",
    category: "tool",
    useAxios: true,
    code: async (ctx) => {
        if (!await ctx.requireMedia(["image"])) return;
        const uploadUrl = await ctx.uploadMedia();
        const apiUrl = ctx.api.createUrl("nexray", "/tools/ocr", {
            url: uploadUrl
        });
        const result = (await ctx.request.get(apiUrl)).data.result.text;
        await ctx.reply(result);
    }
};