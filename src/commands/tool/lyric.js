const config = require("../../config");

module.exports = {
    name: "lyric",
    aliases: ["lirik"],
    category: "tool",
    useAxios: true,
    code: async (ctx) => {
        const input = await ctx.requireText("one last kiss - hikaru utada", {
            allowQuoted: false
        });
        if (!input) return;

        const apiUrl = ctx.api.createUrl("nexray", "/search/lyrics", {
            q: input
        });
        const result = (await ctx.request.get(apiUrl)).data?.result;
        if (!result?.lyrics?.plain_lyrics) return await ctx.reply(ctx.format.info(config.msg.notFound));
        await ctx.reply(
            `✦ — ${result.lyrics.plain_lyrics}\n` +
            "\n" +
            `❖ ${ctx.format.bold("Judul")}: ${result.title}\n` +
            `❖ ${ctx.format.bold("Artis")}: ${result.artist}`
        );
    }
};