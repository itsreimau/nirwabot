import util from "node:util";
import { monospace } from "../../lib/format.js";

export default {
    name: "eval",
    type: "hears",
    match: /^==> |^=> /,
    silentError: true,
    run: async ({
        client,
        m,
        db,
        config,
        commands,
        isOwnerUser
    }) => {
        if (!isOwnerUser) return;

        const isAsync = m.text.startsWith("==> ");
        const code = m.text.slice(isAsync ? 4 : 3);
        const AsyncFunction = Object.getPrototypeOf(async function() {}).constructor;

        const result = isAsync ? await new AsyncFunction("client", "m", "db", "config", "commands", code)(client, m, db, config, commands) : await new Function("client", "m", "db", "config", "commands", `return (${code})`)(client, m, db, config, commands);

        const formatted = util.inspect(result, {
            depth: 2,
            maxArrayLength: 100,
            maxStringLength: 2000
        });
        await m.reply(monospace(formatted));
    }
};