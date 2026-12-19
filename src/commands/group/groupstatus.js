import { detectMedia, downloadMedia, usage } from "../../lib/helpers.js";

export default {
    name: "groupstatus",
    aliases: ["gcsw", "swgc", "upgcsw", "upswgc"],
    category: "group",
    permissions: {
        admin: true,
        group: true
    },
    run: async ({
        client,
        m,
        text,
        prefix,
        command
    }) => {
        const input = (text || "").trim() || m.quoted?.text || "";
        const mediaType = detectMedia(m, ["image", "video"]);

        if (!input && !mediaType)
            return await usage(m, {
                prefix,
                command,
                example: "halo, dunia!"
            });

        const statusOpts = {
            groupStatus: true,
            closeFriends: {
                name: m.pushName || "Admin",
                emoji: "🏷️"
            }
        };

        if (mediaType) {
            const buffer = await downloadMedia(client, m);
            if (!buffer) return await m.reply("Gagal mengunduh media.");
            await client.sendMedia(m.chat, buffer, input, null, null, statusOpts);
        } else {
            await client.sendText(m.chat, input, null, null, statusOpts);
        }

        await m.reply("Group status terkirim.");
    }
};