module.exports = {
    name: "pinterest",
    aliases: ["pin"],
    category: "tool",
    useAxios: true,
    permissions: {
        ticket: true
    },
    code: async (ctx) => {
        const input = await ctx.requireText("rei ayanami", {
            allowQuoted: false
        });
        if (!input) return;

        const apiUrl = ctx.api.createUrl("varhad", "/search/pinterest", {
            query: input,
            limit: Math.floor(Math.random() * 1000) + 1
        });
        const result = ctx.helper.getRandomElement((await ctx.request.get(apiUrl)).data.result);
        await ctx.reply({
            image: {
                url: result
            },
            caption: `❖ ${ctx.format.bold("Kueri")}: ${input}`,
            buttons: [{
                text: "Ambil Lagi",
                id: `${ctx.used.prefix + ctx.used.command} ${input}`
            }]
        });
    }
};