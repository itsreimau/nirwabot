const config = require("../../config");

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
        const urlCode = new URL(url).pathname.split("/").filter(Boolean).pop();
        if (!urlCode) return await ctx.reply(ctx.format.info(config.msg.invalidUrl));
        await ctx.groups.acceptInvite(urlCode);
        await ctx.reply(ctx.format.info("Berhasil join grup."));
    }
};