import { createUrl } from "../../lib/api.js";
import { requireText } from "../../lib/helpers.js";

export default {
    name: "stickermeme",
    aliases: ["smeme", "stikermeme"],
    category: "maker",
    run: async ({
        client,
        m,
        text,
        prefix,
        command,
        config
    }) => {
        const input = await requireText(m, text, "get in the fucking robot|shinji!", {
            prefix,
            command,
            allowQuoted: false
        });
        if (!input) return;

        const media = await requireMedia(m, ["image", "sticker"], {
            prefix,
            command
        });
        if (!media) return;

        let [top, bottom] = input.split("|");
        [top, bottom] = bottom ? [top || " ", bottom] : [" ", top || " "];

        const uploadUrl = await uploadMedia(client, m);
        if (!uploadUrl) return await m.reply("Gagal mengunggah media.");

        const resultUrl = createUrl("nexray", "/maker/smeme", {
            text_atas: top,
            text_bawah: bottom,
            background: uploadUrl
        });

        await client.sendSticker(m.chat, resultUrl, m, {
            name: config.stickerPack,
            publisher: config.stickerAuthor
        });
    }
};