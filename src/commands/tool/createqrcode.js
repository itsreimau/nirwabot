module.exports = {
    name: "createqrcode",
    aliases: ["createqr"],
    category: "tool",
    useAxios: true,
    permissions: {
        ticket: true
    },
    code: async (ctx) => {
        const input = await ctx.requireText("rei ayanami", {
            allowQuoted: false
        });
        if (!input) return;

        const result = ctx.api.createUrl("faaa", "/faa/qr-create", {
            text: input
        });
        await ctx.reply({
            image: {
                url: result
            }
        });
    }
};