import { formatDuration } from "../../lib/format.js";

export default {
    name: "ping",
    aliases: ["p"],
    category: "info",
    run: async ({
        client,
        m
    }) => {
        const start = process.hrtime.bigint();
        const sent = await m.reply("Pong!");
        const elapsedMs = Number(process.hrtime.bigint() - start) / 1e6;
        const text = `Pong! ${formatDuration(elapsedMs, ["milidetik"])}`;

        if (sent?.id) {
            const creds = client.getCredentials?.();
            await client.message.send(m.chat, text, {
                editKey: {
                    id: sent.id,
                    participant: m.isGroup ? creds?.meLid || creds?.meJid : undefined
                }
            }).catch(() => {});
        }
    }
};