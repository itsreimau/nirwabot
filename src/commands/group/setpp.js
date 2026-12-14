const config = require("../../config");

module.exports = {
    name: "setpp",
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    code: async (ctx) => {
        if (!await ctx.requireMedia(["image"])) return;
        const buffer = await ctx.downloadMedia();
        if (!buffer) return await ctx.reply(ctx.format.info(config.msg.error));
        const image = ctx.msg.message?.imageMessage || ctx.quoted?.msg?.message?.imageMessage;
        const dimensions = image?.width && image?.height ? ctx.helper.calculateDimensions(image.width, image.height) : undefined;
        await ctx.group().updateProfilePicture(buffer, dimensions);
        await ctx.reply(ctx.format.info("PP grup diubah."));
    }
};