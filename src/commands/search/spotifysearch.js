import { createUrl, request } from "../../lib/api.js";
import { bold } from "../../lib/format.js";
import { isValidUrl, requireText } from "../../lib/helpers.js";

export default {
    name: "spotifysearch",
    aliases: ["spotify", "spotifys"],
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
                text: "Download",
                id: `${prefix}spotifydl ${input}`
            }], m, {
                text: "Terdeteksi URL Spotify, klik tombol di bawah untuk mengunduh.",
            }).catch(async () => await m.reply(`Gunakan ${prefix}spotifydl ${input}`));

        const apiUrl = createUrl("zellrayy", "/search/spotify", {
            q: input
        });
        const res = await request.get(apiUrl);
        const result = res.data?.result;
        if (!Array.isArray(result) || !result.length) return await m.reply("Hasil tidak ditemukan.");

        const out = result.map(item =>
            `${bold("Judul")}: ${item.title}\n` +
            `${bold("Artis")}: ${item.artist}\n` +
            `${bold("URL")}: ${item.spotifyUrl}`
        ).join("\n\n");
        await m.reply(out);
    }
};