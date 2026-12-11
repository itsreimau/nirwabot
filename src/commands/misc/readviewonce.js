module.exports = {
    name: "readviewonce",
    aliases: ["rvo"],
    category: "misc",
    code: async (ctx) => {
        if (!await ctx.requireMedia(["audio", "image", "video"], ["quoted"])) return;
        const msgType = ctx.quoted.getMessageType();
        const quotedContent = ctx.quoted.msg.message?.[msgType];
        if (!quotedContent?.viewOnce)
            return await ctx.usage({
                actions: ["reply"],
                types: ["viewOnce"]
            });

        const clonedMessage = {
            ...ctx.quoted.msg.message,
            [msgType]: {
                ...quotedContent
            }
        };
        delete clonedMessage[msgType].viewOnce;
        await ctx.sendMessage(ctx.id, {
            ...clonedMessage,
            raw: true
        });
    }
};