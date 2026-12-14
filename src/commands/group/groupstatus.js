const config = require("../../config");

module.exports = {
    name: "groupstatus",
    aliases: ["gcsw", "swgc", "upgcsw", "upswgc"],
    category: "group",
    permissions: {
        admin: true,
        group: true
    },
    code: async (ctx) => {
        const input = ctx.text || ctx.quoted?.body;
        const type = ctx.isMedia(["image", "video"]);
        if (!input && !type)
            return await ctx.usage({
                example: "halo, dunia!"
            });

        const buffer = type ? await ctx.downloadMedia() : null;
        if (type && !buffer) return await ctx.reply(ctx.format.info(config.msg.error));

        const content = type ? {
            [type]: buffer,
            caption: input
        } : {
            text: input
        };
        await ctx.reply({
            ...content,
            statusAudience: {
                listName: ctx.sender.pushName,
                listEmoji: "🏷️"
            },
            groupStatus: true
        });
        await ctx.reply(ctx.format.info("Group status terkirim."));
    }
};