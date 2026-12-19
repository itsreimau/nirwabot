import { createUrl, request } from "../../lib/api.js";
import { bold } from "../../lib/format.js";
import { parseFlag, requireText } from "../../lib/helpers.js";

export default {
    name: "play",
    category: "downloader",
    run: async ({
        client,
        m,
        text,
        prefix,
        command
    }) => {
        const flag = parseFlag(text, {
            index: {
                type: "string",
                short: "i",
                default: "0"
            },
            source: {
                type: "string",
                short: "s",
                default: "youtube"
            }
        });

        const input = await requireText(m, flag.input, "one last kiss - hikaru utada -i 0 -s spotify", {
            prefix,
            command,
            allowQuoted: false,
            flags: {
                "-i <number>": "Indeks hasil",
                "-s <text>": "Sumber: spotify, youtube (default: youtube)"
            }
        });
        if (!input) return;

        const searchIndex = Math.max(0, Number(flag.index) || 0);
        const isSpotify = String(flag.source || "youtube").toLowerCase() === "spotify";

        const searchApiUrl = createUrl("zellrayy", isSpotify ? "/search/spotify" : "/search/youtube", {
            q: input
        });
        const searchRes = await request.get(searchApiUrl);
        const searchResult = searchRes.data?.result?.[searchIndex];
        const trackUrl = isSpotify ? searchResult?.spotifyUrl : searchResult?.url;

        if (!trackUrl) return await m.reply("Tidak ditemukan.");

        await m.reply(
            [
                `${bold("Judul")}: ${searchResult.title}`,
                `${bold("Artis")}: ${isSpotify ? searchResult.artist : searchResult.channel?.name || "Unknown"}`
                `${bold("URL")}: ${trackUrl}`
            ].join("\n")
        );

        const downloadApiUrl = createUrl("nexray", isSpotify ? "/downloader/spotify" : "/downloader/ytmp3", {
            url: trackUrl
        });
        const dlRes = await request.get(downloadApiUrl);
        const downloadUrl = dlRes.data?.result?.url;
        if (!downloadUrl) return await m.reply("Audio gagal diunduh.");

        await client.sendMedia(m.chat, downloadUrl, "", m, {
            audio: true,
            mimetype: "audio/mpeg"
        });
    }
};