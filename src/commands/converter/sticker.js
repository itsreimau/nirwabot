const config = require("../../runtime/config");

module.exports = {
    name: "sticker",
    aliases: ["s", "stiker"],
    category: "converter",
    permissions: {
        ticket: true
    },
    code: async (ctx) => {
        const flag = ctx.flag({
            audio: {
                type: "string",
                short: "a",
                default: null
            }
        });
        if (!ctx.isMedia(["image", "video"]))
            return await ctx.usage({
                actions: ["send", "reply"],
                types: ["image", "video"],
                example: "-a https://example.com/audio.mp3",
                flags: {
                    "-a": "Ambil audio langsung dari video (tanpa value)",
                    "-a <url>": "Audio dari URL eksternal"
                }
            });

        if (!flag.audio) {
            const buffer = await ctx.msg.media.download() || await ctx.quoted.msg.media.download();
            const [packname, author] = ctx.text?.split("|") || [];
            return await ctx.reply({
                sticker: buffer
            }, {
                pack: packname || config.sticker.packname,
                author: author || config.sticker.author
            });
        }

        if (ctx.helper.isUrl(flag.audio))
            return await ctx.core.sendStAudioMessage(ctx.id, {
                image: await ctx.msg.media.download() || await ctx.quoted.msg.media.download(),
                audioUrl: flag.audio,
                audioOptions: {
                    mimetype: "audio/m4a"
                }
            }, {
                quoted: ctx.msg
            });

        if (!ctx.isMedia(["video"])) return await ctx.reply(ctx.format.info("Media harus video untuk ambil audio langsung. Atau gunakan -a <url_audio>."));

        const buffer = await ctx.msg.media.download() || await ctx.quoted.msg.media.download();
        await ctx.core.sendStAudioMessage(ctx.id, {
            video: buffer,
            audio: buffer,
            audioOptions: {
                mimetype: "audio/m4a"
            }
        }, {
            quoted: ctx.msg
        });
    }
};