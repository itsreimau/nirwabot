import { downloadMedia, requireMedia, usage } from "../../lib/helpers.js";

export default {
    name: "readviewonce",
    aliases: ["rvo"],
    category: "misc",
    run: async ({
        client,
        m,
        prefix,
        command
    }) => {
        const type = await requireMedia(m, ["audio", "image", "video"], {
            prefix,
            command,
            sources: ["quoted"],
        });
        if (!type) return;

        const quotedMsgType = m.quoted?.msgType;
        const rawContent = m.quoted?.[quotedMsgType] || m.quoted?.message?.[quotedMsgType] || m.quoted;

        const isViewOnce = Boolean(rawContent?.viewOnce || m.quoted?.viewOnce || m.quoted?.message?.viewOnceMessage || m.quoted?.message?.viewOnceMessageV2 || m.quoted?.message?.viewOnceMessageV2Extension);

        if (!isViewOnce)
            return await usage(m, {
                prefix,
                command,
                actions: ["reply"],
                types: ["viewOnce"],
            });

        const buffer = await downloadMedia(client, m, ["quoted"]);
        if (!buffer) return await m.reply("Gagal mengunduh media sekali lihat.");

        const extra = type === "audio" ? {
            audio: true,
            mimetype: "audio/mpeg"
        } : undefined;
        await client.sendMedia(m.chat, buffer, m.quoted?.text || "", m, extra);
    }
};