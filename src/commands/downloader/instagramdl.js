const config = require("../../runtime/config");

module.exports = {
    name: "instagramdl",
    aliases: ["ig", "igdl", "instagram"],
    category: "downloader",
    useAxios: true,
    permissions: {
        ticket: true
    },
    code: async (ctx) => {
        const url = await ctx.requireUrl("https://www.instagram.com/p/DVKVfnVjyep");
        if (!url) return;
        const apiUrl = ctx.api.createUrl("delirius", "/download/instagram", {
            url
        });
        const items = (await ctx.request.get(apiUrl)).data?.data;
        if (!Array.isArray(items) || !items.length) return await ctx.reply(ctx.format.info(config.msg.notFound));
        const album = items.filter(res => res?.type && res?.url).map(res => ({
            [res.type]: {
                url: res.url
            }
        }));
        if (!album.length) return await ctx.reply(ctx.format.info(config.msg.notFound));
        await ctx.reply({
            album,
            caption: `❖ ${ctx.format.bold("URL")}: ${url}`
        });
    }
};