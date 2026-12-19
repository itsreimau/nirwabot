import { createUrl } from "../../lib/api.js";
import { bold } from "../../lib/format.js";
import { requireMedia, requireText, uploadMedia } from "../../lib/helpers.js";

export default {
    name: "nanobanana",
    aliases: ["nano"],
    category: "ai",
    permissions: {
        premium: true
    },
    run: async ({
        client,
        m,
        text,
        prefix,
        command
    }) => {
        const input = await requireText(m, text, "make it evangelion art style", {
            prefix,
            command,
            allowQuoted: false
        });
        if (!input) return;

        const media = await requireMedia(m, ["image"], {
            prefix,
            command
        });
        if (!media) return;

        const imageUrl = await uploadMedia(client, m);
        if (!imageUrl) return await m.reply("Gagal mengunggah gambar.");

        const resultUrl = createUrl("andre", "/api", {
            endpoint: "editimg",
            prompt: input,
            imageUrl
        });

        await client.sendMedia(m.chat, resultUrl, `${bold("Prompt")}: ${input}`, m);
    }
};