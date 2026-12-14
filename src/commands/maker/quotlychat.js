const config = require("../../config");

module.exports = {
    name: "quotlychat",
    aliases: ["qc", "quotly"],
    category: "maker",
    useAxios: true,
    code: async (ctx) => {
        const input = await ctx.requireText("get in the fucking robot, shinji!");
        if (!input) return;
        if (input.length > 1000) return await ctx.reply(ctx.format.info("Maks 1000 karakter."));
        const source = !ctx.text && ctx.quoted ? ctx.quoted : ctx;
        const profilePictureUrl = await ctx.core.profilePictureUrl(source.sender.jid).catch(() => "https://placehold.net/avatar.png");
        const result = ctx.api.createUrl("nexray", "/maker/qc", {
            text: input,
            name: source.sender?.pushName || "Unknown",
            avatar: profilePictureUrl,
            color: "abu"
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