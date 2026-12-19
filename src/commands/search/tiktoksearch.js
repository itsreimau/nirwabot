import { createUrl, request } from "../../lib/api.js";
import { bold } from "../../lib/format.js";
import { getRandomElement, requireText } from "../../lib/helpers.js";

export default {
    name: "tiktoksearch",
    aliases: ["tiktoks", "ttsearch"],
    category: "search",
    run: async ({
        client,
        m,
        text,
        prefix,
        command
    }) => {
        const input = await requireText(m, text, "evangelion", {
            prefix,
            command,
            allowQuoted: false
        });
        if (!input) return;

        const apiUrl = createUrl("zellrayy", "/search/tiktok", {
            q: input
        });
        const res = await request.get(apiUrl);
        const selected = getRandomElement(res.data?.result);
        if (!selected?.play) return await m.reply("Video tidak ditemukan.");

        await client.sendInteractive(m.chat, [{
            text: "Ambil Lagi",
            id: `${prefix}${command} ${input}`
        }], m, {
            media: selected.play,
            text: `${bold("Kueri")}: ${input}`
        }).catch(async () => await client.sendMedia(m.chat, selected.play, `${bold("Kueri")}: ${input}`, m));
    }
};