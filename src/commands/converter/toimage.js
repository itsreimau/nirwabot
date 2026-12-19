import { convertWebp } from "../../lib/helpers.js";

export default {
    name: "toimage",
    aliases: ["toimg", "topng"],
    category: "converter",
    run: async ({
        client,
        m,
        prefix,
        command
    }) => {
        const resultUrl = await convertWebp(client, m, "png", {
            prefix,
            command
        });
        if (!resultUrl) return;

        await client.sendMedia(m.chat, resultUrl, "", m);
    }
};