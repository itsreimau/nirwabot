import { getJidUser, getTimeInfo, isSameJid } from "../../lib/helpers.js";

function createTopCommand(name, aliases, sortDirection) {
    return {
        name,
        aliases,
        category: "group",
        permissions: {
            group: true
        },
        run: async ({
            client,
            m,
            db,
            config,
            metadata
        }) => {
            const group = db.getGroup(m.chat);
            const currentMembers = metadata?.participants || (await client.group.queryGroupMetadata(m.chat)).participants || [];
            const memberIds = currentMembers.map(p => p.jid || p.lid || p.phoneNumber).filter(Boolean);

            const {
                yearMonth
            } = getTimeInfo(config.timeZone);
            let members = group.members || [];
            let dirty = false;

            if (group.lastTopResetMonth && group.lastTopResetMonth !== yearMonth) {
                members = members.map(member => ({
                    ...member,
                    sent: 0
                }));
                group.lastTopResetMonth = yearMonth;
                dirty = true;
            } else if (!group.lastTopResetMonth) {
                group.lastTopResetMonth = yearMonth;
                dirty = true;
            }

            const filtered = members.filter(member => memberIds.some(id => isSameJid(id, member.id)));
            if (filtered.length !== members.length) {
                members = filtered;
                dirty = true;
            }

            if (dirty) {
                group.members = members;
                db.save();
            }

            const creds = client.getCredentials?.();
            const senderKey = m.senderLid || m.sender;

            const ranked = members.filter(member => !isSameJid(member.id, creds?.meLid) && !isSameJid(member.id, creds?.meJid)).sort((a, b) => (sortDirection === "asc" ? a.sent - b.sent : b.sent - a.sent)).slice(0, 10);

            if (!ranked.length) return await m.reply("Belum ada data aktivitas.");

            const mentions = [];
            const lines = ranked.map((member, idx) => {
                const isSelf = isSameJid(member.id, senderKey);
                let displayName = member.pushName || getJidUser(member.id);
                if (isSelf) {
                    displayName = `@${getJidUser(member.id)}`;
                    mentions.push(member.id);
                }
                return `${idx + 1}. ${displayName} - ${member.sent} pesan`;
            });

            await client.sendText(m.chat, lines.join("\n"), m, mentions.length ? {
                mentions
            } : undefined);
        }
    };
}

export default [createTopCommand("topsider", ["sider"], "asc"), createTopCommand("topyapping", ["yapping"], "desc")];