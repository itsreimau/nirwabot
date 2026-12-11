const config = require("../../../runtime/config");

module.exports = {
    name: "join",
    aliases: ["j"],
    category: "owner",
    permissions: {
        owner: true,
        restrict: true
    },
    code: async (ctx) => {
        const url = await ctx.requireUrl(config.bot.groupLink);
        if (!url) return;
        const urlCode = new URL(url).pathname.split("/").pop();
        await ctx.groups.acceptInvite(urlCode);
        await ctx.reply(ctx.format.info("Berhasil join grup."));
    }
};