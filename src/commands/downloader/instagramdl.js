import { createUrl, request } from "../../lib/api.js";
import { bold } from "../../lib/format.js";
import { requireUrl } from "../../lib/helpers.js";

export default {
    name: "instagramdl",
    aliases: ["ig", "igdl", "instagram"],
    category: "downloader",
    run: async ({
        client,
        m,
        args,
        prefix,
        command
    }) => {
        const url = await requireUrl(m, args[0], "https://www.instagram.com/p/DVKVfnVjyep", {
            prefix,
            command
        });
        if (!url) return;

        const apiUrl = createUrl("zellrayy", "/download/instagram", {
            url
        });
        const res = await request.get(apiUrl);
        const items = res.data?.result?.media;
        if (!Array.isArray(items) || !items.length) return await m.reply("Media tidak ditemukan.");

        const mediaItems = items.filter(item => item?.url);
        if (!mediaItems.length) return await m.reply("Media tidak ditemukan.");

        const caption = `${bold("URL")}: ${url}`;
        if (mediaItems.length === 1) return await client.sendMedia(m.chat, mediaItems[0].url, caption, m);

        await client.sendAlbum(m.chat, mediaItems.map((item, index) => ({
            media: item.url,
            caption: index === 0 ? caption : "",
        })), m);
    }
};