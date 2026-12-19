import { downloadMedia, requireMedia } from "../../lib/helpers.js";

export default {
    name: "setbotcover",
    aliases: ["setcoverbot"],
    category: "owner",
    permissions: {
        owner: true
    },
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

        const buffer = await downloadMedia(client, m);
        if (!buffer) return await m.reply("Gagal mengunduh gambar.");

        await client.business.updateCoverPhoto(buffer);
        await m.reply("Foto sampul bot diubah.");
    }
};