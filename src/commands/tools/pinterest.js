import { createUrl, request } from "../../lib/api.js";
import { bold } from "../../lib/format.js";
import { getRandomElement, requireText } from "../../lib/helpers.js";

export default {
    name: "pinterest",
    aliases: ["pin"],
    category: "tools",
    run: async ({
        client,
        m,
        text,
        prefix,
        command
    }) => {
        const input = await requireText(m, text, "rei ayanami", {
            prefix,
            command,
            allowQuoted: false
        });
        if (!input) return;

        const apiUrl = createUrl("zellrayy", "/search/pinterest", {
            q: input,
            limit: Math.floor(Math.random() * 100) + 1
        });
        const res = await request.get(apiUrl);
        const selected = getRandomElement(res.data?.result);
        if (!selected?.url) return await m.reply("Gambar tidak ditemukan.");

        const caption = `${bold("Kueri")}: ${input}`;
        await client.sendInteractive(m.chat, [{
            text: "Ambil Lagi",
            id: `${prefix}${command} ${input}`
        }], m, {
            media: selected.url,
            text: caption
        }).catch(async () => await client.sendMedia(m.chat, selected.url, caption, m));
    }
};