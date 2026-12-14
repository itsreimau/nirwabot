module.exports = {
    name: "ping",
    aliases: ["p"],
    category: "information",
    code: async (ctx) => {
        const start = process.hrtime.bigint();
        const pongMsg = await ctx.reply(ctx.format.info("Pong!"));
        const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
        if (pongMsg?.key) await ctx.edit(ctx.format.info(`Pong! ${ctx.format.convertMsToDuration(elapsedMs, ["milidetik"])}`), pongMsg.key);
    }
};