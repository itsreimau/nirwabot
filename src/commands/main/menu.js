import { bold, formatDuration, ucwords } from "../../lib/format.js";
import { getJidUser, getUserStatus, isOwner } from "../../lib/helpers.js";

const categories = {
    ai: "AI",
    converter: "Converter",
    downloader: "Downloader",
    group: "Group",
    maker: "Maker",
    profile: "Profile",
    search: "Search",
    tools: "Tools",
    owner: "Owner",
    info: "Info",
    misc: "Misc"
};

function formatPerms(perms = {}) {
    let tag = "";
    if (perms.group) tag += " [G]";
    if (perms.owner) tag += " [O]";
    if (perms.premium) tag += " [P]";
    if (perms.private) tag += " [PC]";
    return tag;
}

export default {
    name: "menu",
    aliases: ["allmenu", "help"],
    category: "main",
    run: async ({
        client,
        m,
        args,
        prefix,
        command,
        db,
        config,
        commands
    }) => {
        const input = args[0]?.toLowerCase();

        if (input || command === "allmenu") {
            const selectedCats = input === "all" || command === "allmenu" ? Object.keys(categories) : categories[input] ? [input] : [];

            if (!selectedCats.length) return await m.reply("Kategori tidak ditemukan.");

            const allCmds = Array.from(commands.values());
            const sections = [];

            for (const cat of selectedCats) {
                const list = allCmds.filter(c => c.category === cat);
                if (!list.length) continue;
                const lines = list.map(c => `- ${prefix}${c.name}${formatPerms(c.permissions)}`);
                sections.push(`${bold(categories[cat] || cat)}\n${lines.join("\n")}`);
            }

            if (!sections.length) return await m.reply("Belum ada perintah di kategori ini.");

            const body = `${sections.join("\n\n")}\n\n[G] grup | [O] owner | [P] premium | [PC] private`;

            return await client.sendInteractive(m.chat, [{
                text: "Owner",
                id: `${prefix}owner`
            }, {
                text: "Donasi",
                id: `${prefix}donate`
            }], m, {
                text: body,
                footer: config.botName
            }).catch(async () => await m.reply(body));
        }

        const senderKey = m.senderLid || m.sender;
        const isOwnerUser = isOwner(senderKey, config.ownerJids, m.fromMe);
        const user = db.getUser(senderKey, m.pushName);

        const summary = [
            `Halo @${getJidUser(senderKey)}, saya ${config.botName}.`,
            "",
            `${bold("Status")}: ${getUserStatus(user, isOwnerUser)}`,
            `${bold("Mode")}: ${ucwords(db.settings.mode)}`,
            `${bold("Uptime")}: ${formatDuration(Date.now() - config.readyAt)}`,
            `${bold("Database")}: ${Object.keys(db.users).length} user, ${Object.keys(db.groups).length} grup`
        ].join("\n");

        const rows = [{
            title: "Semua Perintah",
            description: "Lihat seluruh daftar perintah",
            id: `${prefix}menu all`
        }, ...Object.entries(categories).map(([key, label]) => ({
            title: label,
            description: `Perintah kategori ${label}`,
            id: `${prefix}menu ${key}`
        }))];

        await client.sendInteractive(m.chat, [{
            title: "Daftar Menu",
            sections: [{
                title: "Kategori",
                rows
            }]
        }, {
            text: "Owner",
            id: `${prefix}owner`
        }, {
            text: "Donasi",
            id: `${prefix}donate`
        }, ], m, {
            media: config.botThumbnail,
            text: summary,
            footer: config.ownerName
        }).catch(async () => {
            await client.sendText(m.chat, `${summary}\n\nKetik ${prefix}menu all untuk melihat semua perintah.`, m, {
                mentions: [senderKey]
            });
        });
    }
};