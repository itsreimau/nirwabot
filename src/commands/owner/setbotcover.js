module.exports = {
    name: "setbotcover",
    aliases: ["setcoverbot"],
    category: "owner",
    permissions: {
        owner: true
    },
    code: async (ctx) => {
        if (!await ctx.requireMedia(["image"])) return;
        const buffer = await ctx.downloadMedia();
        await ctx.core.updateCoverPhoto(buffer);
        await ctx.reply(ctx.format.info("Cover bot diubah."));
    }
};