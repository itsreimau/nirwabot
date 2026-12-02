module.exports = {
    name: "iphonequotedchat",
    aliases: ["iqc"],
    category: "maker",
    useAxios: true,
    permissions: {
        ticket: true
    },
    code: async (ctx) => {
        const input = await ctx.requireText("get in the fucking robot, shinji!");
        if (!input) return;
        if (input.length > 1000) return await ctx.reply(ctx.format.info("Maks 1000 karakter."));
        const result = ctx.api.createUrl("nexray", "/maker/iqc", {
            text: input
        });
        await ctx.reply({
            image: {
                url: result
            }
        });
    }
};