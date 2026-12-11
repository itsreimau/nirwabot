const config = require("../../../runtime/config");

module.exports = {
    name: "nanobanana",
    aliases: ["nano"],
    category: "ai",
    useAxios: true,
    permissions: {
        premium: true
    },
    code: async (ctx) => {
        const input = await ctx.requireText("make it evangelion art style", {
            allowQuoted: false
        });
        if (!input) return;
        if (!await ctx.requireMedia(["image"])) return;

        const uploadUrl = await ctx.uploadMedia();
        if (!uploadUrl) return await ctx.reply(ctx.format.info(config.msg.error));
        const result = ctx.api.createUrl("andre", "/api", {
            endpoint: "editimg",
            prompt: input,
            imageUrl: uploadUrl
        });
        await ctx.reply({
            image: {
                url: result
            },
            caption: `❖ ${ctx.format.bold("Prompt")}: ${input}`
        });
    }
};