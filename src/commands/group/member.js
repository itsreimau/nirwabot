import { getJidUser, getTarget, isGroupOwner, usage } from "../../lib/helpers.js";

export default [{
    name: "add",
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true,
        restrict: true
    },
    run: async ({
        client,
        m,
        args,
        prefix,
        command
    }) => {
        const target = await getTarget(client, m, args, ["text"]);
        if (!target.id)
            return await usage(m, {
                prefix,
                command,
                example: "6281234567891"
            });

        const digits = getJidUser(target.id);
        const lookup = await client.profile.getLidsByPhoneNumbers([digits]).catch(() => []);
        if (lookup?.[0]?.status === "out") return await m.reply("Akun tidak terdaftar di WhatsApp.");

        const res = await client.group.addParticipants(m.chat, [target.id]);
        const first = res?.[0];
        if (first && first.status !== "ok") return await m.reply(`Gagal menambahkan (${first.code}).`);
        await m.reply("Anggota ditambahkan.");
    }
}, {
    name: "kick",
    aliases: ["dor", "kik"],
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true,
        restrict: true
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

        if (isGroupOwner(metadata, target.id)) return await m.reply("Tidak bisa mengeluarkan owner grup.");

        await client.group.removeParticipants(m.chat, [target.id]);
        await m.reply("Anggota dikeluarkan.");
    }
}];