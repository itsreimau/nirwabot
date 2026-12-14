const config = require("../../config");

function createBratCommand({
    name,
    aliases,
    endpoint
}) {
    return {
        name,
        aliases,
        category: "maker",
        useAxios: true,
        code: async (ctx) => {
            const input = await ctx.requireText("get in the fucking robot, shinji!");
            if (!input) return;
            if (input.length > 1000) return await ctx.reply(ctx.format.info("Maks 1000 karakter."));
            const result = ctx.api.createUrl("zellrayy", endpoint, {
                q: input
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
}

module.exports = [createBratCommand({
    name: "brat",
    aliases: ["br"],
    endpoint: "/maker/brat"
}), createBratCommand({
    name: "bratgif",
    aliases: ["brv", "bratvid", "bratvideo"],
    endpoint: "/maker/bratvideo"
})];