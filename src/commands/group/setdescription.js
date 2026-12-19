import { requireText } from "../../lib/helpers.js";

export default {
    name: "setdescription",
    aliases: ["setdesc"],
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
        const input = await requireText(m, text, "Deskripsi grup baru", {
            prefix,
            command
        });
        if (!input) return;

        await client.group.setDescription(m.chat, input);
        await m.reply("Deskripsi grup diubah.");
    }
};