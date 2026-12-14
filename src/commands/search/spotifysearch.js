const config = require("../../config");

module.exports = {
    name: "spotifysearch",
    aliases: ["spotify", "spotifys"],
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
                    text: "Download",
                    id: `${ctx.used.prefix}spotifydl ${input}`
                }]
            });

        const apiUrl = ctx.api.createUrl("zellrayy", "/search/spotify", {
            q: input
        });
        const result = (await ctx.request.get(apiUrl)).data?.result;
        if (!Array.isArray(result) || !result.length) return await ctx.reply(ctx.format.info(config.msg.notFound));
        const text = result.map(res =>
            `❖ ${ctx.format.bold("Judul")}: ${res.title}\n` +
            `❖ ${ctx.format.bold("Artis")}: ${res.artist}\n` +
            `❖ ${ctx.format.bold("URL")}: ${res.spotifyUrl}`
        ).join("\n\n");
        await ctx.reply(text.trim() || ctx.format.info(config.msg.notFound));
    }
};