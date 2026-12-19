import { Utilities } from "@itsliaaa/starforge";
import { getJidUser } from "../../lib/helpers.js";

export default {
    name: "owner",
    aliases: ["creator", "developer"],
    category: "info",
    run: async ({
        client,
        m,
        config
    }) => {
        const seen = new Set();
        const contacts = [];

        for (const jid of config.ownerJids) {
            let pnJid = Utilities.isJidPn(jid) ? jid : null;
            if (!pnJid) {
                const resolved = await client.resolveUserJid(jid).catch(() => null);
                pnJid = resolved?.phoneNumber || null;
            }
            if (!pnJid) continue;
            const number = getJidUser(pnJid);
            if (!number || seen.has(number)) continue;
            seen.add(number);
            contacts.push({
                name: config.ownerName,
                org: config.botName,
                number
            });
        }

        if (!contacts.length) return await m.reply(`Owner: ${config.ownerName}`);

        await client.sendContact(m.chat, contacts, m);
    }
};