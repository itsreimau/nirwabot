import { createUrl } from "../../lib/api.js";
import { requireMedia, uploadMedia } from "../../lib/helpers.js";

export default {
    name: "removebackground",
    aliases: ["removebg"],
    category: "tools",
    run: async ({
        client,
        m,
        prefix,
        command
    }) => {
        const media = await requireMedia(m, ["image"], {
            prefix,
            command
        });
        if (!media) return;

        const uploadUrl = await uploadMedia(client, m);
        if (!uploadUrl) return await m.reply("Gagal mengunggah gambar.");

        const resultUrl = createUrl("nexray", "/tools/removebg", {
            url: uploadUrl
        });
        await client.sendMedia(m.chat, resultUrl, "", m);
    }
};