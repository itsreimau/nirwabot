import { getRandomElement, handleSetText } from "../../lib/helpers.js";

const validKeys = ["goodbye", "intro", "welcome"];

const listText = [
    "- goodbye (Teks keluar grup, variabel: %tag%, %subject%, %description%)",
    "- intro (Teks intro grup)",
    "- welcome (Teks sambutan, variabel: %tag%, %subject%, %description%)",
].join("\n");

export default {
    name: "settext",
    aliases: ["settxt"],
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    run: async ({
        m,
        prefix,
        command,
        db
    }) => {
        const group = db.getGroup(m.chat);
        await handleSetText(m, {
            targetObj: group,
            validKeys: validKeys,
            prefix,
            command,
            example: getRandomElement(["welcome Selamat datang %tag% di %subject%!", "welcome delete"]),
            listText: listText,
            onSave: () => db.save()
        });
    }
};