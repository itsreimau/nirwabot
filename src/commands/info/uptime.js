import { formatDuration } from "../../lib/format.js";

export default {
    name: "uptime",
    aliases: ["runtime"],
    category: "info",
    run: async ({
        m,
        config
    }) => {
        await m.reply(`Aktif selama ${formatDuration(Date.now() - config.readyAt)}.`);
    }
};