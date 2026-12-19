import { inlineCode } from "../../lib/format.js";
import { getTarget, isSameJid, usage } from "../../lib/helpers.js";

function createPendingCommand({
    name,
    method,
    allNote,
    allReply,
    singleReply
}) {
    return {
        name,
        category: "group",
        permissions: {
            admin: true,
            botAdmin: true,
            group: true
        },
        run: async ({
            client,
            m,
            args,
            prefix,
            command
        }) => {
            const pendings = await client.group.queryMembershipApprovalRequests(m.chat);

            if (args[0]?.toLowerCase() === "all") {
                if (!pendings.length) return await m.reply("Tidak ada anggota pending.");
                const allJids = pendings.map(p => p.jid);
                await client.group[method](m.chat, allJids);
                return await m.reply(`${allReply} (${allJids.length}).`);
            }

            const target = await getTarget(client, m, args, ["text"]);
            if (!target.id)
                return await usage(m, {
                    prefix,
                    command,
                    example: "6281234567891",
                    notes: [`Ketik ${inlineCode(`${prefix}${command} all`)} ${allNote}`],
                });

            const match = pendings.find(p => isSameJid(p.jid, target.id));
            if (!match) return await m.reply("Tidak ada di daftar pending.");

            await client.group[method](m.chat, [match.jid]);
            await m.reply(singleReply);
        }
    };
}

export default [createPendingCommand({
    name: "approve",
    method: "approveMembershipRequests",
    allNote: "untuk menyetujui semua",
    allReply: "Semua permintaan disetujui",
    singleReply: "Permintaan disetujui."
}), createPendingCommand({
    name: "reject",
    method: "rejectMembershipRequests",
    allNote: "untuk menolak semua",
    allReply: "Semua permintaan ditolak",
    singleReply: "Permintaan ditolak."
})];