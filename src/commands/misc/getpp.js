const config = require("../../config");

module.exports = {
    name: "getpp",
    aliases: ["pp"],
    category: "misc",
    code: async (ctx) => {
        const target = await ctx.target();
        if (!target.id)
            return await ctx.usage({
                example: "@6281234567891",
                notes: ["Balas/quote pesan target."]
            });

        const result = await ctx.core.profilePictureUrl(target.id).catch(() => null);
        if (!result) return await ctx.reply(ctx.format.info(config.msg.notFound));
        await ctx.reply({
            image: {
                url: result
            },
            caption: `❖ ${ctx.format.bold("Akun")}: @${ctx.getId(target.id)}`,
            mentions: [target.id]
        });
    }
};