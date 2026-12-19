import { inlineCode } from "../../lib/format.js";
import { requireText } from "../../lib/helpers.js";

const groupOptions = [
    "open (Buka grup)",
    "close (Tutup grup)",
    "lock (Kunci edit info grup)",
    "unlock (Buka kunci edit info grup)",
    "approve (Aktifkan persetujuan masuk)",
    "disapprove (Nonaktifkan persetujuan masuk)",
    "invite (Semua anggota bisa menambah anggota)",
    "restrict (Hanya admin yang bisa menambah anggota)"
];

export default {
    name: "group",
    aliases: ["g"],
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    run: async ({
        client,
        m,
        text,
        prefix,
        command
    }) => {
        const input = await requireText(m, text, "open", {
            prefix,
            command,
            allowQuoted: false,
            notes: [`Ketik ${inlineCode(`${prefix}${command} list`)} untuk daftar`]
        });
        if (!input) return;

        const key = input.toLowerCase();
        if (key === "list") return await m.reply(groupOptions.map(o => `- ${o}`).join("\n"));

        const actions = {
            open: () => client.group.setSetting(m.chat, "announcement", false),
            close: () => client.group.setSetting(m.chat, "announcement", true),
            lock: () => client.group.setSetting(m.chat, "restrict", true),
            unlock: () => client.group.setSetting(m.chat, "restrict", false),
            approve: () => client.group.setSetting(m.chat, "membership_approval_mode", true),
            disapprove: () => client.group.setSetting(m.chat, "membership_approval_mode", false),
            invite: () => client.group.setMemberAddMode(m.chat, "all_member_add"),
            restrict: () => client.group.setMemberAddMode(m.chat, "admin_add")
        };

        const action = actions[key];
        if (!action) return await m.reply(`Setelan "${input}" tidak valid.`);

        await action();
        await m.reply("Setelan grup diubah.");
    }
};