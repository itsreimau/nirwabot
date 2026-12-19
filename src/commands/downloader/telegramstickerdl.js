import { createUrl, request } from "../../lib/api.js";
import { requireUrl } from "../../lib/helpers.js";

function chunkArray(arr, size) {
    return Array.from({
        length: Math.ceil(arr.length / size)
    }, (_, idx) => arr.slice(idx * size, idx * size + size));
}

export default {
    name: "telegramstickerdl",
    aliases: ["telegramsticker", "telesticker", "telestickerdl"],
    category: "downloader",
    permissions: {
        premium: true
    },
    run: async ({
        client,
        m,
        args,
        prefix,
        command,
        config
    }) => {
        const url = await requireUrl(m, args[0], "https://t.me/addstickers/reigalaxybllue", {
            prefix,
            command
        });
        if (!url) return;

        const apiUrl = createUrl("nexray", "/tools/telegram-sticker", {
            url
        });
        const res = await request.get(apiUrl);
        const result = res.data?.result;

        if (!Array.isArray(result?.sticker) || !result.sticker.length) return await m.reply("Stiker tidak ditemukan.");

        const staticStickers = result.sticker.filter(s => !s.is_animated && s.url);
        if (!staticStickers.length) return await m.reply("Tidak ada stiker statis yang tersedia.");

        const chunks = chunkArray(staticStickers, 60);
        for (let i = 0; i < chunks.length; i++) {
            const chunk = chunks[i];
            await client.sendStickerPack(m.chat, chunk.map(s => s.url), m, {
                name: result.title || "Telegram Stickers",
                publisher: config.botName,
                description: `${result.name || "Sticker Pack"}${chunks.length > 1 ? ` (${i + 1}/${chunks.length})` : ""}`,
                cover: chunk[0].url
            });
        }
    }
};