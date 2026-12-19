import { createUrl } from "../../lib/api.js";
import { requireText } from "../../lib/helpers.js";

export default {
    name: "iphonequotedchat",
    aliases: ["iqc"],
    category: "maker",
    run: async ({
        client,
        m,
        text,
        prefix,
        command
    }) => {
        const input = await requireText(m, text, "get in the fucking robot, shinji!", {
            prefix,
            command
        });
        if (!input) return;

        if (input.length > 1000) return await m.reply("Maksimal 1000 karakter.");

        const resultUrl = createUrl("nexray", "/maker/iqc", {
            text: input
        });
        await client.sendMedia(m.chat, resultUrl, "", m);
    }
};