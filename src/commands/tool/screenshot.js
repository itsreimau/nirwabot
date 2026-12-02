module.exports = {
    name: "screenshot",
    aliases: ["ss"],
    category: "tool",
    useAxios: true,
    permissions: {
        ticket: true
    },
    code: async (ctx) => {
        const url = await ctx.requireUrl("https://itsreimau.is-a.dev");
        if (!url) return;
        const apiUrl = ctx.api.createUrl("varhad", "/tools/ssweb", {
            url
        });
        const result = (await ctx.request.get(apiUrl)).data.result.download;
        await ctx.reply({
            image: {
                url: result
            },
            caption: `❖ ${ctx.format.bold("URL")}: ${url}`
        });
    }
};