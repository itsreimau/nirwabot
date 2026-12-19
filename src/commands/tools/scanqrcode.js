import { createUrl, request } from "../../lib/api.js";
import { requireMedia, uploadMedia } from "../../lib/helpers.js";

export default {
    name: "scanqrcode",
    aliases: ["scanqr"],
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

        const apiUrl = createUrl("faaa", "/faa/qr-detect", {
            url: uploadUrl
        });
        const res = await request.get(apiUrl);
        const result = res.data?.result;
        await m.reply(result || "QR Code tidak terdeteksi.");
    }
};