import { requireText } from "../../lib/helpers.js";

export default {
    name: "getinput",
    aliases: ["input"],
    category: "misc",
    run: async ({
        m,
        text,
        prefix,
        command
    }) => {
        const input = await requireText(m, text, "rei ayanami", {
            prefix,
            command
        });
        if (!input) return;

        await m.reply(input);
    },
};