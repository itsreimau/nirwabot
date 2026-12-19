import { createUrl, request } from "../../lib/api.js";
import { bold } from "../../lib/format.js";
import { isValidUrl, requireText } from "../../lib/helpers.js";

export default {
    name: "youtubesearch",
    aliases: ["youtube", "youtubes", "yt", "yts", "ytsearch"],
    category: "search",
    run: async ({
        client,
        m,
        text,
        prefix,
        command
    }) => {
        const input = await requireText(m, text, "one last kiss - hikaru utada", {
            prefix,
            command,
            allowQuoted: false
        });
        if (!input) return;

        if (isValidUrl(input))
            return await client.sendInteractive(m.chat, [{
                text: "Download Audio",
                id: `${prefix}youtubeaudio ${input}`
            }, {
                text: "Download Video",
                id: `${prefix}youtubevideo ${input}`
            }], m, {
                text: "Terdeteksi URL YouTube, pilih format unduhan."
            }).catch(async () => await m.reply(`Gunakan ${prefix}youtubeaudio ${input} atau ${prefix}youtubevideo ${input}`));

        const apiUrl = createUrl("zellrayy", "/search/youtube", {
            q: input
        });
        const res = await request.get(apiUrl);
        const result = res.data?.result;
        if (!Array.isArray(result) || !result.length) return await m.reply("Hasil tidak ditemukan.");

        const out = result.map(item =>
            `${bold("Judul")}: ${item.title}\n` +
            `${bold("Channel")}: ${item.channel?.name || "Unknown"}\n` +
            `${bold("URL")}: ${item.url}`
        ).join("\n\n");
        await m.reply(out);
    }
};