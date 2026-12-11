const config = require("../../../runtime/config");

module.exports = {
    name: "pinterest",
    aliases: ["pin"],
    category: "tool",
    useAxios: true,
    code: async (ctx) => {
        const input = await ctx.requireText("rei ayanami", {
            allowQuoted: false
        });
        if (!input) return;

        const apiUrl = ctx.api.createUrl("zellrayy", "/search/pinterest", {
            q: input,
            limit: Math.floor(Math.random() * 1000) + 1
        });
        const items = (await ctx.request.get(apiUrl)).data?.result;
        const result = ctx.helper.getRandomElement(items);
        if (!result) return await ctx.reply(ctx.format.info(config.msg.notFound));
        await ctx.reply({
            image: {
                url: result.url
            },
            caption: `❖ ${ctx.format.bold("Kueri")}: ${input}`,
            buttons: [{
                text: "Ambil Lagi",
                id: `${ctx.used.prefix + ctx.used.command} ${input}`
            }]
        });
    }
};