const config = require("../../config");

module.exports = {
    name: "bypassshortlink",
    aliases: ["bypasslink"],
    category: "tool",
    useAxios: true,
    permissions: {
        premium: true
    },
    code: async (ctx) => {
        const url = await ctx.requireUrl("https://itsreimau.is-a.dev");
        if (!url) return;
        const apiUrl = ctx.api.createUrl("omegatech", "/api/tools/all-bypass", {
            url
        });
        const result = (await ctx.request.get(apiUrl)).data?.result;
        await ctx.reply(result || ctx.format.info(config.msg.notFound));
    }
};