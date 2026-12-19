import { syncOwnerLids } from "../../lib/helpers.js";

export default {
    name: "synclid",
    aliases: ["fixlid"],
    category: "owner",
    permissions: {
        owner: true
    },
    run: async ({
        client,
        m,
        config
    }) => {
        const synced = await syncOwnerLids(client, config.ownerJids);
        config.ownerJids = synced;
        await m.reply(`LID owner disinkronkan (${synced.length} JID terdaftar).`);
    }
};