import { inlineCode, ucwords } from "../../lib/format.js";
import { requireText } from "../../lib/helpers.js";

const options = {
    antiaudio: "Anti audio",
    antidocument: "Anti dokumen",
    antiimage: "Anti gambar",
    antisticker: "Anti stiker",
    antivideo: "Anti video",
    antigcsw: "Anti group status",
    antilink: "Anti link",
    antispam: "Anti spam",
    antitagsw: "Anti tag status",
    antitoxic: "Anti toxic",
    autokick: "Keluarkan otomatis saat melanggar opsi anti",
    welcome: "Sambutan anggota masuk/keluar"
};

export default {
    name: "setoption",
    aliases: ["setopt"],
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    run: async ({
        m,
        text,
        prefix,
        command,
        db
    }) => {
        const input = await requireText(m, text, "antilink", {
            prefix,
            command,
            allowQuoted: false,
            notes: [
                `Ketik ${inlineCode(`${prefix}${command} list`)} untuk daftar`,
                `Ketik ${inlineCode(`${prefix}${command} status`)} untuk status`
            ]
        });
        if (!input) return;

        const group = db.getGroup(m.chat);
        group.options ||= {};

        const normalized = input.toLowerCase().replace(/-/g, "");
        if (normalized === "list") {
            const list = Object.entries(options).map(([k, desc]) => `- ${k} (${desc})`);
            return await m.reply(list.join("\n"));
        }

        if (normalized === "status") {
            const status = Object.keys(options).map(opt => `- ${ucwords(opt)}: ${group.options[opt] ? "Aktif" : "Nonaktif"}`);
            return await m.reply(status.join("\n"));
        }

        if (!(normalized in options)) return await m.reply(`Opsi "${input}" tidak valid.`);

        const nextState = !group.options[normalized];
        group.options[normalized] = nextState;
        db.save();
        await m.reply(`Opsi ${normalized} ${nextState ? "diaktifkan" : "dinonaktifkan"}.`);
    }
};