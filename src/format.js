const moment = require("moment-timezone");

const bold = (text) => `*${text}*`;
const italic = (text) => `_${text}_`;
const info = (text) => `ⓘ ${italic(text)}`;
const inlineCode = (text) => `\`${text}\``;
const monospace = (text) => `\`\`\`${text}\`\`\``;
const quote = (text) => `> ${text}`;
const strikethrough = (text) => `~${text}~`;
const ucwords = (text) => text ? text.toLowerCase().replace(/\b\w/g, (t) => t.toUpperCase()) : "";

function convertMsToDuration(ms, requestedParts = null) {
    if (!ms || ms <= 0) return "0 detik";
    const duration = moment.duration(ms);
    const hasLargerUnits = duration.asSeconds() >= 1;
    const units = {
        tahun: duration.years(),
        bulan: duration.months(),
        minggu: duration.weeks(),
        hari: duration.days(),
        jam: duration.hours(),
        menit: duration.minutes(),
        detik: duration.seconds(),
        milidetik: duration.milliseconds()
    };
    const parts = [];
    if (requestedParts?.length) {
        for (const part of requestedParts) {
            if (part in units) parts.push(`${units[part]} ${part}`);
        }
    } else {
        for (const [unit, value] of Object.entries(units)) {
            if (unit === "milidetik" ? (!hasLargerUnits && value > 0) : value > 0) parts.push(`${value} ${unit}`);
        }
    }
    return parts.length ? parts.join(" ") : "0 detik";
}

function formatSize(byteCount, withPerSecond = false) {
    const suffix = withPerSecond ? "/s" : "";
    if (!byteCount || byteCount <= 0) return `0 Bytes${suffix}`;
    const units = ["Bytes", "KB", "MB", "GB", "TB"];
    let index = 0;
    let size = byteCount;
    while (size >= 1024 && index < units.length - 1) {
        size /= 1024;
        index++;
    }
    return `${size.toFixed(2)} ${units[index]}${suffix}`;
}

function generateInstruction({
    actions = ["send"],
    types = ["text"],
    used,
    example,
    notes,
    flags
} = {}) {
    const actionsList = {
        send: "Kirim",
        reply: "Balas"
    };
    const mediaTypes = {
        audio: "audio",
        document: "dokumen",
        image: "gambar",
        sticker: "stiker",
        text: "teks",
        video: "video",
        viewOnce: "sekali lihat"
    };
    const joinList = (items) => items.length > 1 ? `${items.slice(0, -1).join(", ")} atau ${items.at(-1)}` : items[0];
    const action = actions.map(key => actionsList[key]).join("/");
    const type = joinList(types.map(key => mediaTypes[key]));
    const flagLines = Object.entries(flags || {}).map(([flag, desc]) => `- ${inlineCode(flag)}: ${desc}`);
    const noteLines = (notes || []).map(note => `- ${note}`);
    return [
        info(`${action} ${type}.`),
        example && used && `Contoh: ${inlineCode(`${used.prefix + used.command} ${example}`)}`,
        noteLines.length &&
        "Catatan:\n" +
        noteLines.join("\n"),
        flagLines.length &&
        "Flag:\n" +
        flagLines.join("\n")
    ].filter(Boolean).join("\n");
}

const staticLists = {
    group: [
        "open (Buka grup)",
        "close (Tutup grup)",
        "lock (Kunci grup)",
        "unlock (Buka kunci grup)",
        "approve (Aktifkan persetujuan masuk)",
        "disapprove (Nonaktifkan persetujuan masuk)",
        "invite (Izinkan anggota menambah anggota)",
        "restrict (Hanya admin yang bisa menambah anggota)"
    ],
    mode: [
        "premium (Mode premium, hanya merespons pengguna premium dan owner)",
        "group (Mode group, hanya merespons dalam grup)",
        "private (Mode private, hanya merespons dalam obrolan pribadi)",
        "public (Mode publik, merespons dalam grup dan obrolan pribadi)",
        "self (Mode self, hanya merespons dirinya sendiri dan owner)"
    ],
    osettext: [
        "donate - Variabel tersedia: %tag%, %name%, %prefix%, %command%, %footer%, %readmore% (Atur teks donasi)",
        "price - Variabel tersedia: %tag%, %name%, %prefix%, %command%, %footer%, %readmore% (Atur teks harga)",
        "qris (Atur gambar QRIS untuk donasi, harus berupa link)"
    ],
    settext: [
        "goodbye (Teks goodbye, variabel yang tersedia: %tag%, %subject%, %description%)",
        "intro (Teks intro)",
        "welcome (Teks welcome, variabel yang tersedia: %tag%, %subject%, %description%)"
    ]
};

async function getList(ctx, type) {
    try {
        if (type === "alkitab") {
            const data = (await ctx.request.get("https://api-alkitab.vercel.app/api/book")).data?.data;
            if (!Array.isArray(data) || !data.length) return null;
            return data.map(l =>
                `❖ ${bold("Kitab")}: ${l.name} (${l.abbr})\n` +
                `❖ ${bold("Jumlah Bab")}: ${l.chapter}`
            ).join("\n");
        }
        if (type === "alquran") {
            const data = (await ctx.request.get("https://raw.githubusercontent.com/penggguna/QuranJSON/master/quran.json")).data;
            if (!Array.isArray(data) || !data.length) return null;
            return data.map(l =>
                `❖ ${bold("Surah")}: ${l.name} (${l.number_of_surah})\n` +
                `❖ ${bold("Jumlah Ayat")}: ${l.number_of_ayah}`
            ).join("\n");
        }
        if (type === "setoption") {
            const data = [
                "antiaudio (Anti audio)", "antidocument (Anti dokumen)", "antiimage (Anti gambar)",
                "antisticker (Anti stiker)", "antivideo (Anti video)", "antigcsw (Anti GC SW)",
                "antilink (Anti link)", "antispam (Anti spam)", "antitagsw (Anti Tag SW)",
                "antitoxic (Anti toxic, seperti bahasa kasar)",
                `autokick (Dikeluarkan secara otomatis, jika ada yang melanggar salah satu opsi ${inlineCode("anti...")})`,
                "welcome (Sambutan member)"
            ];
            return data.map(l => `❖ ${l}`).join("\n");
        }
        if (staticLists[type]) return staticLists[type].map(l => `❖ ${l}`).join("\n");
        return info(`Tipe tidak diketahui: ${type}`);
    } catch {
        return null;
    }
}

module.exports = {
    bold,
    convertMsToDuration,
    formatSize,
    generateInstruction,
    info,
    inlineCode,
    italic,
    list: {
        get: getList
    },
    monospace,
    quote,
    strikethrough,
    ucwords
};