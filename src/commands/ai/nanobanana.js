module.exports = {
    name: "nanobanana",
    aliases: ["nano"],
    category: "ai",
    useAxios: true,
    permissions: {
        ticket: true,
        premium: true
    },
    code: async (ctx) => {
        const input = await ctx.requireText("make it evangelion art style", {
            allowQuoted: false
        });
        if (!input) return;
        if (!await ctx.requireMedia(["image"])) return;

        const uploadUrl = await ctx.msg.media.upload() || await ctx.quoted.msg.media.upload();
        const result = ctx.api.createUrl("faaa", "/faa/nano-banana", {
            url: uploadUrl,
            prompt: input
        });
        await ctx.reply({
            image: {
                url: result
            },
            caption: `❖ ${ctx.format.bold("Prompt")}: ${input}`
        });
    }
};