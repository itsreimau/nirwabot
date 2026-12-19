import { downloadMedia, requireMedia, resizeProfilePicture } from "../../lib/helpers.js";

export default {
    name: "setpp",
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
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
        await client.profile.setProfilePicture(jpeg, m.chat);
        await m.reply("Foto profil grup diubah.");
    }
};