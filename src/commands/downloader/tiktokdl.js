import { createUrl, request } from "../../lib/api.js";
import { bold } from "../../lib/format.js";
import { requireUrl } from "../../lib/helpers.js";

export default {
    name: "tiktokdl",
    aliases: ["tiktok", "tt", "ttdl"],
    category: "downloader",
    run: async ({
        client,
        m,
        args,
        prefix,
        command
    }) => {
        const url = await requireUrl(m, args[0], "https://www.tiktok.com/@netflixanime/video/7596931111805078805", {
            prefix,
            command
        });
        if (!url) return;

        const apiUrl = createUrl("zellrayy", "/download/tiktok", {
            url
        });
        const res = await request.get(apiUrl);
        const result = res.data?.result;
        if (!result) return await m.reply("Media tidak ditemukan.");

        const caption = `${bold("URL")}: ${url}`;
        if (Array.isArray(result.images) && result.images.length) {
            if (result.images.length === 1)
                await client.sendMedia(m.chat, result.images[0], caption, m);
            else
                await client.sendAlbum(m.chat, result.images.map(imgUrl, idx => ({
                    media: imgUrl,
                    caption: idx === 0 ? caption : ""
                })), m);
            return;
        }

        if (result.play) return await client.sendMedia(m.chat, result.play, caption, m);

        await m.reply("Media tidak ditemukan.");
    }
};