import { requireUrl } from "../../lib/helpers.js";

export default {
    name: "join",
    aliases: ["j"],
    category: "owner",
    permissions: {
        owner: true,
        restrict: true
    },
    run: async ({
        client,
        m,
        args,
        prefix,
        command,
        config
    }) => {
        const example = config.botGroupLink || "https://chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv";
        const url = await requireUrl(m, args[0], example, {
            prefix,
            command
        });
        if (!url) return;

        const code = new URL(url).pathname.split("/").filter(Boolean).pop();
        if (!code) return await m.reply("Kode undangan grup tidak valid.");

        await client.group.joinGroupViaLink(code);
        await m.reply("Berhasil bergabung ke grup.");
    }
};