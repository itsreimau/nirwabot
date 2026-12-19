import { createUrl, request } from "../../lib/api.js";
import { bold } from "../../lib/format.js";
import { requireText } from "../../lib/helpers.js";

export default {
    name: "lyric",
    aliases: ["lirik"],
    category: "tools",
    run: async ({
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

        const apiUrl = createUrl("nexray", "/search/lyrics", {
            q: input
        });
        const res = await request.get(apiUrl);
        const result = res.data?.result;
        if (!result?.lyrics?.plain_lyrics) return await m.reply("Lirik tidak ditemukan.");

        await m.reply(
            `${result.lyrics.plain_lyrics}\n\n` +
            `${bold("Judul")}: ${result.title}\n` +
            `${bold("Artis")}: ${result.artist}`
        );
    }
};