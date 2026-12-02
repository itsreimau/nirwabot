module.exports = {
    name: "flux",
    category: "ai",
    useAxios: true,
    permissions: {
        ticket: true
    },
    code: async (ctx) => {
        const input = await ctx.requireText("anime girl with short blue hair");
        if (!input) return;
        const result = ctx.api.createUrl("nexray", "/ai/ideogram", {
            prompt: input
        });
        await ctx.reply({
            image: {
                url: result
            },
            caption: `❖ ${ctx.format.bold("Prompt")}: ${input}`,
            buttons: [{
                text: "Ambil Lagi",
                id: `${ctx.used.prefix + ctx.used.command} ${input}`
            }]
        });
    }
};