module.exports = {
    name: "toaudio",
    aliases: ["toaud", "tomp3"],
    category: "converter",
    useAxios: true,
    permissions: {
        ticket: true
    },
    code: async (ctx) => {
        if (!await ctx.requireMedia(["video"])) return;
        const buffer = await ctx.msg.media.download() || await ctx.quoted.msg.media.download();
        const result = (await ctx.request.post("https://nekochii-converter.hf.space/mp4tomp3", {
            file: buffer.toString("base64"),
            json: true
        })).data.result;
        await ctx.reply({
            audio: {
                url: result
            },
            mimetype: "audio/mpeg"
        });
    }
};