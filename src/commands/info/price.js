import { applyBotTemplate } from "../../lib/helpers.js";

export default {
    name: "price",
    aliases: ["belibot", "harga"],
    category: "info",
    run: async ({
        client,
        m,
        prefix,
        command,
        db,
        config
    }) => {
        const customText = db.settings.text?.price;
        if (!customText) return await m.reply("Harga sewa/premium belum diatur.");
        const text = applyBotTemplate(customText, {
            m,
            prefix,
            command,
            config
        });
        await client.sendText(m.chat, text, m, {
            mentions: [m.senderLid || m.sender]
        });
    }
};