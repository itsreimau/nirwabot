import { detectMedia, downloadMedia, isValidUrl, usage } from "../../lib/helpers.js";

export default {
    name: "sticker",
    aliases: ["s", "stiker"],
    category: "converter",
    run: async ({
        client,
        m,
        text,
        prefix,
        command,
        config
    }) => {
        const type = detectMedia(m, ["image", "video"]);
        if (!type)
            return await usage(m, {
                prefix,
                command,
                actions: ["send", "reply"],
                types: ["image", "video"],
                example: "-a https://example.com/audio.mp3",
                flags: {
                    "-a": "Ambil audio langsung dari video",
                    "-a <url>": "Audio dari URL eksternal"
                }
            });

        const tokens = (text || "").trim().split(/\s+/).filter(Boolean);
        let audioFlag = false;
        let audioUrl = null;
        const restTokens = [];

        for (let i = 0; i < tokens.length; i++) {
            const tok = tokens[i];
            if (tok === "-a" || tok === "--audio") {
                audioFlag = true;
                const next = tokens[i + 1];
                if (next && isValidUrl(next)) {
                    audioUrl = next;
                    i++;
                }
            } else {
                restTokens.push(tok);
            }
        }

        const buffer = await downloadMedia(client, m);
        if (!buffer) return await m.reply("Gagal mengunduh media.");

        const [packname, author] = restTokens.join(" ").split("|");
        const stickerOpts = {
            name: packname?.trim() || config.stickerPack,
            publisher: author?.trim() || config.stickerAuthor
        };

        if (audioFlag) {
            if (audioUrl) stickerOpts.audio = audioUrl;
            else if (type === "video") stickerOpts.audio = buffer;
            else return await m.reply("Media harus video untuk ambil audio langsung, atau gunakan -a <url_audio>.");
        }

        await client.sendSticker(m.chat, buffer, m, stickerOpts);
    }
};