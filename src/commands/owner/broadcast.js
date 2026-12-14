const config = require("../../config");

const handleBlacklist = async (ctx, botDb, blacklist) => {
    if (!ctx.isGroup()) return await ctx.reply(ctx.format.info(config.msg.group));
    const index = blacklist.indexOf(ctx.id);
    if (index > -1) blacklist.splice(index, 1);
    else blacklist.push(ctx.id);
    botDb.blacklistBroadcast = blacklist;
    botDb.save();
    return await ctx.reply(ctx.format.info(index > -1 ? "Grup dihapus dari blacklist." : "Grup ditambahkan ke blacklist."));
};

const runBroadcast = async (ctx, groupJids, buildPayload) => {
    const {
        delays,
        duration
    } = ctx.helper.calculateDelays(groupJids.length);
    const waitMsg = await ctx.reply(ctx.format.info(`Mengirim ke ${groupJids.length} grup, estimasi ${ctx.format.convertMsToDuration(duration)}`));
    const editProgress = async (text) => {
        if (waitMsg?.key) await ctx.edit(ctx.format.info(text), waitMsg.key);
    };
    let sentCount = 0;
    for (let i = 0; i < groupJids.length; i++) {
        if (ctx.bot.isShuttingDown) break;
        try {
            await ctx.sendMessage(groupJids[i], buildPayload());
            sentCount++;
            await editProgress(`Terkirim ke ${sentCount}/${groupJids.length} grup.`);
            await ctx.helper.delay(delays[i]);
        } catch {}
    }
    await editProgress(`Terkirim ke ${sentCount}/${groupJids.length} grup.`);
};

module.exports = [{
    name: "broadcastgc",
    aliases: ["bc", "bcht", "bcgc", "broadcast"],
    category: "owner",
    permissions: {
        owner: true,
        restrict: true
    },
    code: async (ctx) => {
        const input = await ctx.requireText("halo, dunia!", {
            notes: [
                `Ketik: ${ctx.format.inlineCode(`${ctx.used.prefix + ctx.used.command} blacklist`)} untuk memasukkan grup ke blacklist (Hanya berfungsi pada grup)`
            ]
        });
        if (!input) return;

        const botDb = ctx.db.bot;
        const blacklist = botDb.blacklistBroadcast;
        if (ctx.args[0]?.toLowerCase() === "blacklist") return await handleBlacklist(ctx, botDb, blacklist);

        const groupJids = (await ctx.helper.getBroadcastableGroups(ctx.core, blacklist)).map(g => g.id);
        if (!groupJids.length) return await ctx.reply(ctx.format.info(config.msg.notFound));
        await runBroadcast(ctx, groupJids, () => ({
            image: {
                url: config.bot.thumbnail
            },
            caption: input,
            mentionAll: ctx.used.command === "bcht",
            footer: config.msg.footer,
            buttons: [{
                text: "Hubungi Owner",
                id: `${ctx.used.prefix}owner`
            }, {
                text: "Donasi",
                id: `${ctx.used.prefix}donate`
            }]
        }));
    }
}, {
    name: "broadcastgcsw",
    aliases: ["bcgcsw", "bcswgc"],
    category: "owner",
    permissions: {
        owner: true,
        restrict: true
    },
    code: async (ctx) => {
        const input = ctx.text || ctx.quoted?.body;
        const type = ctx.isMedia(["image", "video"]);
        if (!input && !type)
            return await ctx.usage({
                example: "halo, dunia!",
                notes: [
                    `Ketik: ${ctx.format.inlineCode(`${ctx.used.prefix + ctx.used.command} blacklist`)} untuk memasukkan grup ke blacklist (Hanya berfungsi pada grup)`
                ]
            });

        const botDb = ctx.db.bot;
        const blacklist = botDb.blacklistBroadcast;
        if (ctx.args[0]?.toLowerCase() === "blacklist") return await handleBlacklist(ctx, botDb, blacklist);

        const groupJids = (await ctx.helper.getBroadcastableGroups(ctx.core, blacklist)).map(g => g.id);
        if (!groupJids.length) return await ctx.reply(ctx.format.info(config.msg.notFound));
        const buffer = type ? await ctx.downloadMedia() : null;
        if (type && !buffer) return await ctx.reply(ctx.format.info(config.msg.error));
        const content = type ? {
            [type]: buffer,
            caption: input
        } : {
            text: input
        };
        await runBroadcast(ctx, groupJids, () => ({
            ...content,
            statusAudience: {
                listName: config.bot.name,
                listEmoji: "🏷️"
            },
            groupStatus: true
        }));
    }
}];