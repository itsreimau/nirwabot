const config = require("../../config");

module.exports = {
    name: "spotifydl",
    aliases: ["spotidl"],
    category: "downloader",
    useAxios: true,
    code: async (ctx) => {
        const flag = ctx.flag({
            document: {
                type: "boolean",
                short: "d",
                default: false
            }
        });
        const url = await ctx.requireUrl("https://open.spotify.com/track/5RhWszHMSKzb7KiXk4Ae0M", {
            url: flag.input,
            flags: {
                "-d": "Kirim sebagai dokumen"
            }
        });
        if (!url) return;

        const apiUrl = ctx.api.createUrl("nexray", "/downloader/spotify", {
            url
        });
        const result = (await ctx.request.get(apiUrl)).data?.result;
        if (!result?.url) return await ctx.reply(ctx.format.info(config.msg.notFound));
        await ctx.helper.replyMedia(ctx, {
            url,
            mediaUrl: result.url,
            title: result.title,
            document: flag.document,
            audio: true
        });
    }
};