import { encodeQR } from "@itsliaaa/starforge";
import { requireText } from "../../lib/helpers.js";

export default {
    name: "createqrcode",
    aliases: ["createqr"],
    category: "tools",
    run: async ({
        client,
        m,
        text,
        prefix,
        command
    }) => {
        const input = await requireText(m, text, "rei ayanami", {
            prefix,
            command,
            allowQuoted: false,
        });
        if (!input) return;

        const {
            getPngBuffer
        } = encodeQR(input);
        const pngBuffer = await getPngBuffer();
        await client.sendMedia(m.chat, pngBuffer, "", m);
    }
};