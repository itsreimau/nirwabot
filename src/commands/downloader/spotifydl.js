import { createUrl, request } from "../../lib/api.js";
import { parseFlag, replyMedia, requireUrl } from "../../lib/helpers.js";

export default {
    name: "spotifydl",
    aliases: ["spotidl"],
    category: "downloader",
    run: async ({
        client,
        m,
        text,
        prefix,
        command
    }) => {
        const flag = parseFlag(text, {
            document: {
                type: "boolean",
                short: "d",
                default: false
            }
        });

        const url = await requireUrl(m, flag.input, "https://open.spotify.com/track/5RhWszHMSKzb7KiXk4Ae0M", {
            prefix,
            command,
            flags: {
                "-d": "Kirim sebagai dokumen"
            }
        });
        if (!url) return;

        const apiUrl = createUrl("nexray", "/downloader/spotify", {
            url
        });
        const res = await request.get(apiUrl);
        const result = res.data?.result;
        if (!result?.url) return await m.reply("Tidak ditemukan.");

        await replyMedia(client, m, {
            url,
            mediaUrl: result.url,
            title: result.title,
            document: flag.document,
            audio: true
        });
    }
};