const config = require("../../runtime/config");

module.exports = {
    name: "spotifydl",
    aliases: ["spotidl"],
    category: "downloader",
    useAxios: true,
    permissions: {
        ticket: true
    },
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
            url: url
        });
        const result = (await ctx.request.get(apiUrl)).data?.result;
        if (!result?.url) return await ctx.reply(ctx.format.info(config.msg.notFound));
        const content = flag.document ? {
            document: {
                url: result.url
            },
            fileName: `${result.title || "audio"}.mp3`,
            mimetype: "audio/mpeg",
            caption: `❖ ${ctx.format.bold("URL")}: ${url}`
        } : {
            audio: {
                url: result.url
            },
            mimetype: "audio/mpeg"
        };
        await ctx.reply(content);
    }
};