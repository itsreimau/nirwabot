import { exec } from "node:child_process";
import util from "node:util";
import { monospace } from "../../lib/format.js";

const execAsync = util.promisify(exec);

export default {
    name: "exec",
    type: "hears",
    match: /^\$ /,
    silentError: true,
    run: async ({
        m,
        isOwnerUser
    }) => {
        if (!isOwnerUser) return;

        const command = m.text.slice(2).trim();
        if (!command) return;

        const {
            stdout,
            stderr
        } = await execAsync(command, {
            timeout: 60_000
        });
        await m.reply(monospace(stdout || stderr || "(no output)"));
    }
};