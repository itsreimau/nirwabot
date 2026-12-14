const config = require("../../config");

const usage = {
    example: "https://www.youtube.com/watch?v=0Uhh62MUEic -d",
    flags: {
        "-d": "Kirim sebagai dokumen"
    }
};

function createYoutubeCommand({
    name,
    aliases,
    apiName,
    endpoint,
    urlField,
    audio
}) {
    return {
        name,
        aliases,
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
            const url = await ctx.requireUrl(usage.example, {
                url: flag.input,
                flags: usage.flags
            });
            if (!url) return;

            const apiUrl = ctx.api.createUrl(apiName, endpoint, {
                url
            });
            const result = (await ctx.request.get(apiUrl)).data?.result;
            const mediaUrl = result?.[urlField];
            if (!mediaUrl) return await ctx.reply(ctx.format.info(config.msg.notFound));
            await ctx.helper.replyMedia(ctx, {
                url,
                mediaUrl,
                title: result.title,
                document: flag.document,
                audio
            });
        }
    };
}

module.exports = [createYoutubeCommand({
    name: "youtubeaudio",
    aliases: ["yta", "ytaudio", "ytmp3"],
    apiName: "nexray",
    endpoint: "/downloader/ytmp3",
    urlField: "url",
    audio: true
}), createYoutubeCommand({
    name: "youtubevideo",
    aliases: ["ytmp4", "ytv", "ytvideo"],
    apiName: "zellrayy",
    endpoint: "/download/youtube",
    urlField: "download",
    audio: false
})];