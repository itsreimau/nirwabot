const config = require("../../../runtime/config");

module.exports = {
    name: "pinterestdl",
    aliases: ["pindl"],
    category: "downloader",
    useAxios: true,
    code: async (ctx) => {
        const url = await ctx.requireUrl("https://id.pinterest.com/pin/843580573994363210");
        if (!url) return;
        const apiUrl = ctx.api.createUrl("nexray", "/downloader/pinterest", {
            url
        });
        const result = (await ctx.request.get(apiUrl)).data?.result;
        if (!result?.type || !result?.url) return await ctx.reply(ctx.format.info(config.msg.notFound));
        await ctx.reply({
            [result.image ? "image" : "video"]: {
                url: result.image || result.video
            },
            caption: `❖ ${ctx.format.bold("URL")}: ${url}`
        });
    }
};