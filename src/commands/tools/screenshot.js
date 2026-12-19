import { createUrl, request } from "../../lib/api.js";
import { bold } from "../../lib/format.js";
import { requireUrl } from "../../lib/helpers.js";

export default {
    name: "screenshot",
    aliases: ["ss"],
    category: "tools",
    run: async ({
        client,
        m,
        args,
        prefix,
        command
    }) => {
        const url = await requireUrl(m, args[0], "https://example.com", {
            prefix,
            command
        });
        if (!url) return;

        const apiUrl = createUrl("zellrayy", "/tools/ssweb", {
            url
        });
        const res = await request.get(apiUrl);
        const screenshotUrl = res.data?.result?.screenshot_url;
        if (!screenshotUrl) return await m.reply("Gagal mengambil screenshot.");

        await client.sendMedia(m.chat, screenshotUrl, `${bold("URL")}: ${url}`, m);
    }
};