import { request } from "../../lib/api.js";
import { downloadMedia, requireMedia } from "../../lib/helpers.js";

export default {
    name: "toaudio",
    aliases: ["toaud", "tomp3"],
    category: "converter",
    run: async ({
        client,
        m,
        prefix,
        command
    }) => {
        const media = await requireMedia(m, ["video"], {
            prefix,
            command
        });
        if (!media) return;

        const buffer = await downloadMedia(client, m);
        if (!buffer) return await m.reply("Gagal mengunduh video.");

        const res = await request.post("https://nekochii-converter.hf.space/mp4tomp3", {
            file: buffer.toString("base64"),
            json: true
        });
        const audioUrl = res.data?.result;
        if (!audioUrl) return await m.reply("Konversi audio gagal.");

        await client.sendMedia(m.chat, audioUrl, "", m, {
            audio: true,
            mimetype: "audio/mpeg"
        });
    }
};