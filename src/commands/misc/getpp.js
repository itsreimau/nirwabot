import { bold } from "../../lib/format.js";
import { getJidUser, getTarget, usage } from "../../lib/helpers.js";

export default {
    name: "getpp",
    aliases: ["pp"],
    category: "misc",
    run: async ({
        client,
        m,
        args,
        prefix,
        command
    }) => {
        const target = await getTarget(client, m, args);
        if (!target.id)
            return await usage(m, {
                prefix,
                command,
                example: "@6281234567891",
                notes: ["Balas/quote pesan target."],
            });

        const res = await client.profile.getProfilePicture(target.id, "image").catch(() => null);
        if (!res?.url) return await m.reply("Foto profil tidak ditemukan.");

        await client.sendMedia(m.chat, res.url, `${bold("Akun")}: @${getJidUser(target.id)}`, m, {
            mentions: [target.id]
        });
    }
};