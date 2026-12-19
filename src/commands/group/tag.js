import { getJidUser } from "../../lib/helpers.js";

export default [{
    name: "tagall",
    category: "group",
    permissions: {
        admin: true,
        group: true
    },
    run: async ({
        client,
        m,
        text,
        metadata
    }) => {
        const input = (text || "").trim() || m.quoted?.text || "Halo semua!";
        const participants = metadata?.participants || (await client.group.queryGroupMetadata(m.chat)).participants || [];
        const mentions = participants.map(p => p.jid || p.lid || p.phoneNumber).filter(Boolean);
        const list = mentions.map(id => `@${getJidUser(id)}`).join(" ");

        await client.sendText(m.chat, `${input}\n${"\u200E".repeat(4001)}\n${list}`, m, {
            mentions
        });
    }
}, {
    name: "hidetag",
    aliases: ["h", "ht"],
    category: "group",
    permissions: {
        admin: true,
        group: true
    },
    run: async ({
        client,
        m,
        text
    }) => {
        const input = (text || "").trim() || m.quoted?.text || "Halo semua!";
        await client.sendText(m.chat, input, m, {
            mentionAll: true
        });
    }
}, {
    name: "tagme",
    category: "group",
    permissions: {
        group: true
    },
    run: async ({
        client,
        m
    }) => {
        const senderJid = m.senderLid || m.sender;
        await client.sendText(m.chat, `@${getJidUser(senderJid)}`, m, {
            mentions: [senderJid]
        });
    }
}];