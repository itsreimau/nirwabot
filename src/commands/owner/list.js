import { bold } from "../../lib/format.js";
import { formatExpiration, getJidUser } from "../../lib/helpers.js";

export default [{
    name: "listbanuser",
    aliases: ["listban", "listbanned", "listbanneduser"],
    category: "owner",
    permissions: {
        owner: true
    },
    run: async ({
        client,
        m,
        db
    }) => {
        const entries = Object.entries(db.users).filter(([, user]) => user.banned);
        if (!entries.length) return await m.reply("Tidak ada user yang dibanned.");

        const mentions = entries.map(([jid]) => jid);
        const text = entries.map(([jid]) => `- @${getJidUser(jid)}`).join("\n");
        await client.sendText(m.chat, text, m, {
            mentions
        });
    }
}, {
    name: "listgroup",
    aliases: ["listgc"],
    category: "owner",
    permissions: {
        owner: true
    },
    run: async ({
        client,
        m
    }) => {
        const allGroups = await client.group.queryAllGroups();
        const groups = allGroups.filter(g => !g.announce && !g.isParentGroup && !g.defaultSubgroup);
        if (!groups.length) return await m.reply("Tidak ada grup yang ditemukan.");

        const text = groups.map(g => `${bold("Nama")}: ${g.subject}\n${bold("ID")}: ${g.jid}`).join("\n\n");
        await m.reply(text);
    }
}, {
    name: "listpremiumuser",
    aliases: ["listprem", "listpremium"],
    category: "owner",
    permissions: {
        owner: true
    },
    run: async ({
        client,
        m,
        db
    }) => {
        const now = Date.now();
        const entries = Object.entries(db.users).filter(([, user]) => user.premium && (user.premiumExp == null || user.premiumExp > now));
        if (!entries.length) return await m.reply("Tidak ada user premium.");

        const mentions = entries.map(([jid]) => jid);
        const text = entries.map(([jid, user]) => `- @${getJidUser(jid)} (${formatExpiration(user.premiumExp)})`).join("\n");
        await client.sendText(m.chat, text, m, {
            mentions
        });
    }
}];