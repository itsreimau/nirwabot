import { createUrl, request } from "../../lib/api.js";
import { requireMedia, uploadMedia } from "../../lib/helpers.js";

export default {
    name: "ocr",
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

        const apiUrl = createUrl("nexray", "/tools/ocr", {
            url: uploadUrl
        });
        const res = await request.get(apiUrl);
        const text = res.data?.result?.text;
        await m.reply(text || "Teks tidak terdeteksi.");
    }
};