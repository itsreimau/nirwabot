import { getRandomElement, handleSetText } from "../../lib/helpers.js";

const validKeys = ["donate", "price", "qris"];

const listText = [
    "- donate (Teks donasi, variabel: %tag%, %name%, %prefix%, %command%)",
    "- price (Teks harga sewa/premium)",
    "- qris (URL gambar QRIS untuk donasi)"
].join("\n");

export default {
    name: "osettext",
    aliases: ["osettxt"],
    category: "owner",
    permissions: {
        owner: true
    },
    run: async ({
        m,
        prefix,
        command,
        db
    }) => {
        await handleSetText(m, {
            targetObj: db.settings,
            validKeys: validKeys,
            prefix,
            command,
            example: getRandomElement(["qris https://files.catbox.moe/es2p23.jpeg", "qris delete"]),
            listText: listText,
            onSave: () => db.save()
        });
    },
};