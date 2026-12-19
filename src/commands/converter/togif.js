import { convertWebp } from "../../lib/helpers.js";

export default {
    name: "togif",
    category: "converter",
    run: async ({
        client,
        m,
        prefix,
        command
    }) => {
        const resultUrl = await convertWebp(client, m, "gif", {
            prefix,
            command
        });
        if (!resultUrl) return;

        await client.sendMedia(m.chat, resultUrl, "", m, {
            gifPlayback: true
        });
    }
};