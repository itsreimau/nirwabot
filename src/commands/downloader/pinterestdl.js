import { createUrl, request } from "../../lib/api.js";
import { bold } from "../../lib/format.js";
import { requireUrl } from "../../lib/helpers.js";

export default {
    name: "pinterestdl",
    aliases: ["pindl"],
    category: "downloader",
    run: async ({
        client,
        m,
        args,
        prefix,
        command
    }) => {
        const url = await requireUrl(m, args[0], "https://id.pinterest.com/pin/843580573994363210", {
            prefix,
            command
        });
        if (!url) return;

        const apiUrl = createUrl("nexray", "/downloader/pinterest", {
            url
        });
        const res = await request.get(apiUrl);
        const result = res.data?.result;
        const mediaUrl = result?.image || result?.video;
        if (!mediaUrl) return await m.reply("Media tidak ditemukan.");

        await client.sendMedia(m.chat, mediaUrl, `${bold("URL")}: ${url}`, m);
    }
};