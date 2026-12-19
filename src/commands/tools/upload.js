import { bold } from "../../lib/format.js";
import { requireMedia, uploadMedia } from "../../lib/helpers.js";

export default {
    name: "upload",
    aliases: ["up", "tourl"],
    category: "tools",
    run: async ({
        client,
        m,
        prefix,
        command
    }) => {
        const media = await requireMedia(m, ["audio", "document", "image", "sticker", "video"], {
            prefix,
            command
        });
        if (!media) return;

        const resultUrl = await uploadMedia(client, m);
        if (!resultUrl) return await m.reply("Gagal mengunggah file.");

        await client.sendInteractive(m.chat, [{
            text: "Salin URL",
            copy: resultUrl
        }], m, {
            text: `${bold("URL")}: ${resultUrl}`,
            footer: "File kedaluwarsa 24 jam.",
        }).catch(async () => await m.reply(`${bold("URL")}: ${resultUrl}\nFile kedaluwarsa 24 jam.`));
    }
};