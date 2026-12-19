import os from "node:os";
import { bold, formatDuration, formatSize } from "../../lib/format.js";

export default {
    name: "server",
    category: "info",
    run: async ({
        m,
        db,
        config
    }) => {
        const totalMem = os.totalmem();
        const freeMem = os.freemem();
        const usedMem = totalMem - freeMem;
        const cpus = os.cpus();

        await m.reply(
            [
                `${bold("OS")}: ${os.type()} (${os.platform()})`,
                `${bold("Arch")}: ${os.arch()}`,
                `${bold("Host")}: ${os.hostname()}`,
                "",
                `${bold("Memori")}: ${formatSize(usedMem)} / ${formatSize(totalMem)} (Bebas: ${formatSize(freeMem)})`,
                `${bold("CPU")}: ${cpus[0]?.model || "Unknown"} (${cpus.length} core)`,
                `${bold("Load")}: ${os.loadavg().map(n => n.toFixed(2)).join(", ")}`,
                "",
                `${bold("Node")}: ${process.version}`,
                `${bold("PID")}: ${process.pid}`,
                `${bold("Uptime")}: ${formatDuration(Date.now() - config.readyAt)}`,
                `${bold("Database")}: ${Object.keys(db.users).length} user, ${Object.keys(db.groups).length} grup`
            ].join("\n")
        );
    }
};