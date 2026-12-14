const config = require("../../config");

module.exports = {
    name: "stickerwm",
    aliases: ["take", "swm", "stikerwm"],
    category: "converter",
    code: async (ctx) => {
        const input = ctx.text;
        if (!input)
            return await ctx.usage({
                actions: ["send", "reply"],
                types: ["text", "sticker"],
                example: "stiker saya|itsreimau"
            });
        if (!await ctx.requireMedia(["sticker"], ["quoted"])) return;

        const buffer = await ctx.downloadMedia();
        if (!buffer) return await ctx.reply(ctx.format.info(config.msg.error));
        const [packname, author] = input.split("|");
        await ctx.reply({
            sticker: buffer
        }, {
            pack: packname || config.sticker.packname,
            author: author || config.sticker.author
        });
    }
};