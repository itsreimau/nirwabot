import { downloadMedia, requireMedia, resizeProfilePicture } from "../../lib/helpers.js";

export default {
    name: "setbotpp",
    aliases: ["setppbot"],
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

        const jpeg = await resizeProfilePicture(buffer);
        await client.profile.setProfilePicture(jpeg);
        await m.reply("Foto profil bot diubah.");
    }
};