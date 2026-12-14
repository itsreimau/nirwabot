const config = require("../../config");

module.exports = {
    name: "stickermeme",
    aliases: ["smeme", "stikermeme"],
    category: "maker",
    useAxios: true,
    code: async (ctx) => {
        const input = await ctx.requireText("get in the fucking robot|shinji!", {
            allowQuoted: false
        });
        if (!input) return;
        if (!await ctx.requireMedia(["image", "sticker"])) return;

        let [top, bottom] = input.split("|");
        [top, bottom] = bottom ? [top || " ", bottom] : [" ", top || " "];
        const uploadUrl = await ctx.uploadMedia();
        if (!uploadUrl) return await ctx.reply(ctx.format.info(config.msg.error));
        const result = ctx.api.createUrl("nexray", "/maker/smeme", {
            text_atas: top,
            text_bawah: bottom,
            background: uploadUrl
        });
        await ctx.reply({
            sticker: {
                url: result
            }
        }, {
            pack: config.sticker.packname,
            author: config.sticker.author
        });
    }
};