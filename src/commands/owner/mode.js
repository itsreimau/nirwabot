import { inlineCode } from "../../lib/format.js";
import { requireText } from "../../lib/helpers.js";

const validModes = ["premium", "group", "private", "public", "self"];

const listText = [
    "- public (Bot merespons di semua chat)",
    "- self (Bot hanya merespons owner)",
    "- group (Bot hanya merespons di grup)",
    "- private (Bot hanya merespons di chat pribadi)",
    "- premium (Bot hanya merespons owner & user premium)"
].join("\n");

export default {
    name: "mode",
    aliases: ["m"],
    category: "owner",
    permissions: {
        owner: true
    },
    run: async ({
        m,
        text,
        prefix,
        command,
        db
    }) => {
        const input = await requireText(m, text, "self", {
            prefix,
            command,
            allowQuoted: false,
            notes: [`Ketik ${inlineCode(`${prefix}${command} list`)} untuk daftar mode`]
        });
        if (!input) return;

        const mode = input.toLowerCase();
        if (mode === "list") return await m.reply(`Mode saat ini: ${db.settings.mode}\n\n${listText}`);

        if (!validModes.includes(mode)) return await m.reply(`Mode "${input}" tidak valid.`);

        db.settings.mode = mode;
        db.save();
        await m.reply(`Mode diubah ke ${mode}.`);
    }
};