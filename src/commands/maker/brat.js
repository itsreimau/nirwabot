import { createUrl } from "../../lib/api.js";
import { requireText } from "../../lib/helpers.js";

function createBratCommand({
    name,
    aliases,
    endpoint
}) {
    return {
        name,
        aliases,
        category: "maker",
        run: async ({
            client,
            m,
            text,
            prefix,
            command,
            config
        }) => {
            const input = await requireText(m, text, "get in the fucking robot, shinji!", {
                prefix,
                command
            });
            if (!input) return;

            if (input.length > 1000) return await m.reply("Maksimal 1000 karakter.");

            const resultUrl = createUrl("zellrayy", endpoint, {
                q: input
            });
            await client.sendSticker(m.chat, resultUrl, m, {
                name: config.stickerPack,
                publisher: config.stickerAuthor
            });
        }
    };
}

export default [createBratCommand({
    name: "brat",
    aliases: ["br"],
    endpoint: "/maker/brat"
}), createBratCommand({
    name: "bratgif",
    aliases: ["brv", "bratvid", "bratvideo"],
    endpoint: "/maker/bratvideo"
})];