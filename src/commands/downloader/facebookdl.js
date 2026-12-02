const config = require("../../runtime/config");

module.exports = {
    name: "facebookdl",
    aliases: ["facebook", "fb", "fbdl"],
    category: "downloader",
    useAxios: true,
    permissions: {
        ticket: true
    },
    code: async (ctx) => {
        const url = await ctx.requireUrl("https://www.facebook.com/reel/2796711250580249");
        if (!url) return;
        const apiUrl = ctx.api.createUrl("delirius", "/download/facebook", {
            url
        });
        const result = (await ctx.request.get(apiUrl)).data?.list?.[0]?.url;
        if (!result) return await ctx.reply(ctx.format.info(config.msg.notFound));
        await ctx.reply({
            video: {
                url: result
            },
            caption: `❖ ${ctx.format.bold("URL")}: ${url}`
        });
    }
};