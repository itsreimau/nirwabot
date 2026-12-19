import { requireText } from "../../lib/helpers.js";

export default {
    name: "setname",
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
        const input = await requireText(m, text, "Nama Grup Baru", {
            prefix,
            command,
            allowQuoted: false
        });
        if (!input) return;

        await client.group.setSubject(m.chat, input);
        await m.reply("Nama grup diubah.");
    }
};