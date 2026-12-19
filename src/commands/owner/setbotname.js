import { requireText } from "../../lib/helpers.js";

export default {
    name: "setbotname",
    aliases: ["setnamebot"],
    category: "owner",
    permissions: {
        owner: true
    },
    run: async ({
        client,
        m,
        text,
        prefix,
        command
    }) => {
        const input = await requireText(m, text, "NirWABot", {
            prefix,
            command,
            allowQuoted: false
        });
        if (!input) return;

        await client.profile.setPushName(input);
        await m.reply("Nama profil bot diubah.")
    }
};