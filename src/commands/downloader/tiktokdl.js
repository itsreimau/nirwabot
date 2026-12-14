const config = require("../../config");

module.exports = {
    name: "tiktokdl",
    aliases: ["tiktok", "tt", "ttdl"],
    category: "downloader",
    useAxios: true,
    code: async (ctx) => {
        const url = await ctx.requireUrl("https://www.tiktok.com/@netflixanime/video/7596931111805078805");
        if (!url) return;
        const apiUrl = ctx.api.createUrl("zellrayy", "/download/tiktok", {
            url
        });
        const result = (await ctx.request.get(apiUrl)).data?.result;
        if (!result) return await ctx.reply(ctx.format.info(config.msg.notFound));
        const caption = `❖ ${ctx.format.bold("URL")}: ${url}`;
        if (Array.isArray(result.images) && result.images.length)
            await ctx.reply({
                album: result.images.map(res => ({
                    image: {
                        url: res
                    }
                })),
                caption
            });
        else if (result.play)
            await ctx.reply({
                video: {
                    url: result.play
                },
                caption
            });
        else
            await ctx.reply(ctx.format.info(config.msg.notFound));
    }
};