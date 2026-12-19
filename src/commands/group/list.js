import { formatExpiration, getJidUser } from "../../lib/helpers.js";

export default [{
    name: "listmute",
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    run: async ({
        client,
        m,
        db
    }) => {
        const group = db.getGroup(m.chat);
        const now = Date.now();
        const muteList = (group.mute || []).filter(item => item.expiration == null || item.expiration > now);
        if (!muteList.length) return await m.reply("Daftar mute kosong.");

        const mentions = muteList.map(item => item.id);
        const text = muteList.map(item => `- @${getJidUser(item.id)} (${formatExpiration(item.expiration)})`).join("\n");
        await client.sendText(m.chat, text, m, {
            mentions
        });
    }
}, {
    name: "listpendingmembers",
    aliases: ["pendingmembers"],
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    run: async ({
        client,
        m
    }) => {
        const pendings = await client.group.queryMembershipApprovalRequests(m.chat);
        if (!pendings.length) return await m.reply("Tidak ada anggota pending.");
        const text = pendings.map(p => `- ${getJidUser(p.jid)}`).join("\n");
        await m.reply(text);
    }
}, {
    name: "listwarning",
    aliases: ["listwarn"],
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    run: async ({
        client,
        m,
        db
    }) => {
        const group = db.getGroup(m.chat);
        const warnings = group.warnings || [];
        if (!warnings.length) return await m.reply("Tidak ada anggota yang mendapat warning.");

        const mentions = warnings.map(w => w.id);
        const maxWarnings = group.maxWarnings || 3;
        const text = warnings.map(w => `- @${getJidUser(w.id)} (${w.count}/${maxWarnings})`).join("\n");
        await client.sendText(m.chat, text, m, {
            mentions
        });
    }
}];