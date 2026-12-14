const config = require("../../config");

module.exports = {
    name: "screenshot",
    aliases: ["ss"],
    category: "tool",
    useAxios: true,
    code: async (ctx) => {
        const url = await ctx.requireUrl("https://itsreimau.is-a.dev");
        if (!url) return;
        const apiUrl = ctx.api.createUrl("zellrayy", "/tools/ssweb", {
            url
        });
        const result = (await ctx.request.get(apiUrl)).data?.result?.screenshot_url;
        if (!result) return await ctx.reply(ctx.format.info(config.msg.notFound));
        await ctx.reply({
            image: {
                url: result
            },
            caption: `❖ ${ctx.format.bold("URL")}: ${url}`
        });
    }
};