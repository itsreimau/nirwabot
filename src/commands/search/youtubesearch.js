const config = require("../../config");

module.exports = {
    name: "youtubesearch",
    aliases: ["youtube", "youtubes", "yt", "yts", "ytsearch"],
    category: "search",
    useAxios: true,
    code: async (ctx) => {
        const input = await ctx.requireText("one last kiss - hikaru utada", {
            allowQuoted: false
        });
        if (!input) return;
        if (ctx.helper.isUrl(input))
            return await ctx.reply({
                text: ctx.format.info("Input URL, gunakan tombol download:"),
                buttons: [{
                    text: "Download Audio",
                    id: `${ctx.used.prefix}youtubeaudio ${input}`
                }, {
                    text: "Download Video",
                    id: `${ctx.used.prefix}youtubevideo ${input}`
                }]
            });

        const apiUrl = ctx.api.createUrl("zellrayy", "/search/youtube", {
            q: input
        });
        const result = (await ctx.request.get(apiUrl)).data?.result;
        if (!Array.isArray(result) || !result.length) return await ctx.reply(ctx.format.info(config.msg.notFound));
        const text = result.map(res =>
            `❖ ${ctx.format.bold("Judul")}: ${res.title}\n` +
            `❖ ${ctx.format.bold("Channel")}: ${res.channel?.name || "Unknown"}\n` +
            `❖ ${ctx.format.bold("URL")}: ${res.url}`
        ).join("\n\n");
        await ctx.reply(text.trim() || ctx.format.info(config.msg.notFound));
    }
};