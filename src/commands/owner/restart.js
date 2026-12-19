import { exec } from "node:child_process";
import { basename } from "node:path";

export default {
    name: "restart",
    aliases: ["r"],
    category: "owner",
    permissions: {
        owner: true
    },
    run: async ({
        client,
        m,
        db,
        config
    }) => {
        await m.reply("Memulai ulang bot...");

        db.settings.restart = {
            chat: m.chat,
            timestamp: Date.now(),
            readyAt: config.readyAt
        };
        db.save();
        await db.flush();

        if (process.env.PM2_HOME) {
            const procName = (process.env.name || basename(process.cwd())).replace(/"/g, "");
            return exec(`pm2 restart "${procName}"`);
        }

        await client.disconnect().catch(() => {});
        process.exit(0);
    }
};