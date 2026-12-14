const config = require("../../config");

module.exports = {
    name: "toaudio",
    aliases: ["toaud", "tomp3"],
    category: "converter",
    useAxios: true,
    code: async (ctx) => {
        if (!await ctx.requireMedia(["video"])) return;
        const buffer = await ctx.downloadMedia();
        if (!buffer) return await ctx.reply(ctx.format.info(config.msg.error));
        const result = (await ctx.request.post("https://nekochii-converter.hf.space/mp4tomp3", {
            file: buffer.toString("base64"),
            json: true
        }))?.data?.result;
        if (!result) return await ctx.reply(ctx.format.info(config.msg.notFound));
        await ctx.reply({
            audio: {
                url: result
            },
            mimetype: "audio/mpeg"
        });
    }
};