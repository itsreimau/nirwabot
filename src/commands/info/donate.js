import { applyBotTemplate } from "../../lib/helpers.js";

export default {
    name: "donate",
    aliases: ["donasi", "support"],
    category: "info",
    run: async ({
        client,
        m,
        prefix,
        command,
        db,
        config
    }) => {
        const botText = db.settings.text || {};
        const qrisUrl = botText.qris;
        const customText = botText.donate;

        if (!qrisUrl && !customText) return await m.reply("Info donasi belum diatur.");

        const text = customText ? applyBotTemplate(customText, {
            m,
            prefix,
            command,
            config
        }) : "";

        if (qrisUrl) return await client.sendMedia(m.chat, qrisUrl, text, m);

        await client.sendText(m.chat, text, m, {
            mentions: [m.senderLid || m.sender]
        });
    }
};