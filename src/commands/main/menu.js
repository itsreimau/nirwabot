const config = require("../../config");

const categories = {
    ai: "Artificial Intelligence",
    converter: "Converter",
    downloader: "Downloader",
    group: "Group",
    maker: "Maker",
    profile: "Profile",
    search: "Search",
    tool: "Tool",
    owner: "Owner",
    information: "Information",
    misc: "Miscellaneous"
};

const formatPerms = (perms = {}) => {
    let format = "";
    if (perms.group) format += "Ⓖ";
    if (perms.owner) format += "Ⓞ";
    if (perms.premium) format += "Ⓟ";
    if (perms.private) format += "ⓟ";
    return format;
};

module.exports = {
    name: "menu",
    aliases: ["allmenu", "help"],
    category: "main",
    code: async (ctx) => {
        const {
            cmd
        } = ctx.bot;
        const getCommands = (categories) => {
            const result = {};
            const allCmds = Array.from(cmd.values());
            for (const cat of categories) {
                const filtered = allCmds.filter(c => c.category === cat).map(c => ({
                    name: c.name,
                    permissions: c.permissions || {}
                }));
                if (filtered.length > 0) result[cat] = filtered;
            }
            return result;
        };

        const input = ctx.args[0]?.toLowerCase();
        if (input || ctx.used.command === "allmenu") {
            const selectedCats = input === "all" || ctx.used.command === "allmenu" ? Object.keys(categories) : (categories[input] ? [input] : []);
            const commandsData = getCommands(selectedCats);
            if (!Object.keys(commandsData).length) return await ctx.reply(ctx.format.info("Kategori tidak ditemukan."));

            let text = "";
            for (const [key, list] of Object.entries(commandsData)) {
                text += "╭┈┈┈┈┈┈ ♡\n" +
                    `┊ ✦ — ${ctx.format.bold(categories[key] || key)}\n`;
                for (const c of list) text += `┊ ❖ ${ctx.used.prefix + c.name} ${formatPerms(c.permissions)}\n`;
                text += "╰┈┈┈┈┈┈\n\n";
            }
            text += "Ⓖ = grup | Ⓞ = owner | Ⓟ = premium | ⓟ = private\n";

            const thumbnail = await ctx.helper.getJpegThumbnail(config.bot.thumbnail);
            return await ctx.reply({
                caption: text,
                location: {
                    degreesLatitude: 0,
                    degreesLongitude: 0,
                    name: config.bot.name,
                    address: "Jangan lupa berdonasi agar bot tetap online.",
                    ...(thumbnail && {
                        jpegThumbnail: thumbnail
                    })
                },
                buttons: [{
                    text: "Hubungi Owner",
                    id: `${ctx.used.prefix}owner`
                }, {
                    text: "Donasi",
                    id: `${ctx.used.prefix}donate`
                }]
            });
        }

        const text = `✦ — Halo, @${ctx.getId(ctx.sender.jid)}! Saya ${config.bot.name} milik ${config.owner.name}.\n` +
            "\n" +
            `❖ ${ctx.format.bold("Status")}: ${ctx.helper.getUserStatus(ctx, ctx.db.user)}\n` +
            "\n" +
            `❖ ${ctx.format.bold("Mode")}: ${ctx.format.ucwords(ctx.db.bot.mode)}\n` +
            `❖ ${ctx.format.bold("Uptime")}: ${ctx.format.convertMsToDuration(Date.now() - ctx.me.readyAt)}\n` +
            `❖ ${ctx.format.bold("Database")}: ${ctx.db.users.totalEntries} user, ${ctx.db.groups.totalEntries} grup\n` +
            `❖ ${ctx.format.bold("Library")}: Baileys (${ctx.helper.getBaileysVersion()})\n` +
            "\n" +
            `✧ ${ctx.format.italic("Donasi agar bot tetap online.")}`;

        const rows = Object.keys(categories).map(category => ({
            title: categories[category],
            description: `Klik untuk melihat perintah ${categories[category]}`,
            id: `${ctx.used.prefix + ctx.used.command} ${category}`
        }));
        rows.unshift({
            title: "Semua Kategori",
            description: "Klik untuk melihat semua perintah sekaligus",
            id: `${ctx.used.prefix + ctx.used.command} all`
        });

        await ctx.reply({
            image: {
                url: config.bot.thumbnail
            },
            caption: text,
            mentions: [ctx.sender.jid],
            footer: config.msg.footer,
            optionText: "Opsi",
            optionTitle: "Pilih Opsi",
            offerText: config.bot.name,
            offerCode: config.system.customPairingCode,
            offerUrl: config.bot.groupLink,
            offerExpiration: Date.now() + 2592000000,
            nativeFlow: [{
                text: "Daftar Menu",
                sections: [{
                    title: "Pilih Kategori Menu",
                    highlight_label: "🌕",
                    rows
                }]
            }, {
                text: "Hubungi Owner",
                id: `${ctx.used.prefix}owner`
            }, {
                text: "Donasi",
                id: `${ctx.used.prefix}donate`
            }]
        });
    }
};