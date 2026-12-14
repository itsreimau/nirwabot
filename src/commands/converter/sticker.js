const config = require("../../config");

module.exports = {
    name: "sticker",
    aliases: ["s", "stiker"],
    category: "converter",
    code: async (ctx) => {
        const flag = ctx.flag({
            audio: {
                type: "string",
                short: "a",
                default: ""
            }
        });
        const type = ctx.isMedia(["image", "video"]);
        if (!type)
            return await ctx.usage({
                actions: ["send", "reply"],
                types: ["image", "video"],
                example: "-a https://example.com/audio.mp3",
                flags: {
                    "-a": "Ambil audio langsung dari video (tanpa value)",
                    "-a <url>": "Audio dari URL eksternal"
                }
            });

        const buffer = await ctx.downloadMedia();
        if (!buffer) return await ctx.reply(ctx.format.info(config.msg.error));

        if (!flag.audio) {
            const [packname, author] = flag.input?.split("|") || [];
            return await ctx.reply({
                sticker: buffer
            }, {
                pack: packname || config.sticker.packname,
                author: author || config.sticker.author
            });
        }

        if (typeof flag.audio === "string" && ctx.helper.isUrl(flag.audio))
            return await ctx.core.sendStAudioMessage(ctx.id, {
                [type]: buffer,
                audioUrl: flag.audio,
                audioOptions: {
                    mimetype: "audio/m4a"
                }
            }, {
                quoted: ctx.msg
            });

        if (type !== "video") return await ctx.reply(ctx.format.info("Media harus video untuk ambil audio langsung, atau gunakan -a <url_audio>."));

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