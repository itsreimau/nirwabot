module.exports = {
    name: "readviewonce",
    aliases: ["rvo"],
    category: "misc",
    code: async (ctx) => {
        if (!await ctx.requireMedia(["audio", "image", "video"], ["quoted"])) return;
        const quotedMessage = ctx.quoted.msg.message;
        if (!quotedMessage[ctx.quoted.getMessageType()].viewOnce)
            return await ctx.usage({
                actions: ["reply"],
                types: ["viewOnce"]
            });

        delete quotedMessage[ctx.quoted.getMessageType()].viewOnce;
        await ctx.sendMessage(ctx.id, {
            ...quotedMessage,
            raw: true
        });
    }
};