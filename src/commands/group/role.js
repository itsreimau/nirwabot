import { getTarget, isGroupOwner, usage } from "../../lib/helpers.js";

function createRoleCommand({
    name,
    method,
    replyMsg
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
            command,
            metadata
        }) => {
            const target = await getTarget(client, m, args, ["quoted", "mentioned"]);
            if (!target.id)
                return await usage(m, {
                    prefix,
                    command,
                    example: "@6281234567891",
                    notes: ["Balas/quote pesan target atau tag target."],
                });

            if (isGroupOwner(metadata, target.id)) return await m.reply("Dia owner grup.");

            await client.group[method](m.chat, [target.id]);
            await m.reply(replyMsg);
        }
    };
}

export default [createRoleCommand({
    name: "promote",
    method: "promoteParticipants",
    replyMsg: "Berhasil dijadikan admin."
}), createRoleCommand({
    name: "demote",
    method: "demoteParticipants",
    replyMsg: "Berhasil diturunkan menjadi anggota."
})];