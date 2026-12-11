const config = require("../../../runtime/config");

module.exports = {
    name: "tiktoksearch",
    aliases: ["tiktoks", "ttsearch"],
    category: "search",
    useAxios: true,
    code: async (ctx) => {
        const input = await ctx.requireText("evangelion", {
            allowQuoted: false
        });
        if (!input) return;

        const apiUrl = ctx.api.createUrl("zellrayy", "/search/tiktok", {
            q: input
        });
        const items = (await ctx.request.get(apiUrl)).data?.result;
        const selected = ctx.helper.getRandomElement(items);
        if (!selected?.play) return await ctx.reply(ctx.format.info(config.msg.notFound));
        await ctx.reply({
            video: {
                url: selected.play
            },
            caption: `❖ ${ctx.format.bold("Kueri")}: ${input}`,
            buttons: [{
                text: "Ambil Lagi",
                id: `${ctx.used.prefix + ctx.used.command} ${input}`
            }]
        });
    }
};