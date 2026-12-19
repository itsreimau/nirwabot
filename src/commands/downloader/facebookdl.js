import { createUrl, request } from "../../lib/api.js";
import { bold } from "../../lib/format.js";
import { requireUrl } from "../../lib/helpers.js";

export default {
    name: "facebookdl",
    aliases: ["facebook", "fb", "fbdl"],
    category: "downloader",
    run: async ({
        client,
        m,
        args,
        prefix,
        command
    }) => {
        const url = await requireUrl(m, args[0], "https://www.facebook.com/reel/2796711250580249", {
            prefix,
            command
        });
        if (!url) return;

        const apiUrl = createUrl("zellrayy", "/download/facebook", {
            url
        });
        const res = await request.get(apiUrl);
        const mediaUrl = res.data?.result?.sd || res.data?.result?.hd;
        if (!mediaUrl) return await m.reply("Media tidak ditemukan.");

        await client.sendMedia(m.chat, mediaUrl, `${bold("URL")}: ${url}`, m);
    }
};