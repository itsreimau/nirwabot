import { downloadMedia, requireMedia, usage } from "../../lib/helpers.js";

export default {
    name: "stickerwm",
    aliases: ["take", "swm", "stikerwm"],
    category: "converter",
    run: async ({
        client,
        m,
        text,
        prefix,
        command,
        config
    }) => {
        const input = (text || "").trim();
        if (!input)
            return await usage(m, {
                prefix,
                command,
                actions: ["send", "reply"],
                types: ["text", "sticker"],
                example: "stiker saya|nirwabot"
            });

        const media = await requireMedia(m, ["sticker"], {
            prefix,
            command,
            sources: ["quoted"]
        });
        if (!media) return;

        const buffer = await downloadMedia(client, m, ["quoted"]);
        if (!buffer) return await m.reply("Gagal mengunduh stiker.");

        const [packname, author] = input.split("|");
        await client.sendSticker(m.chat, buffer, m, {
            name: packname?.trim() || config.stickerPack,
            publisher: author?.trim() || config.stickerAuthor
        });
    }
};