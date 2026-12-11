module.exports = {
    name: "upload",
    aliases: ["up", "tourl"],
    category: "tool",
    useAxios: true,
    code: async (ctx) => {
        if (!await ctx.requireMedia(["audio", "document", "image", "sticker", "video"])) return;
        const result = await ctx.uploadMedia();
        await ctx.reply({
            text: `❖ ${ctx.format.bold("URL")}: ${result}`,
            footer: ctx.format.info("File kedaluwarsa 3 jam."),
            nativeFlow: [{
                text: "Salin URL",
                copy: result
            }]
        });
    }
};