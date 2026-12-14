function createMuteCommand({
    name,
    aliases,
    isMute
}) {
    const actionLabel = isMute ? "mute" : "unmute";
    return {
        name,
        ...(aliases && {
            aliases
        }),
        category: "group",
        permissions: {
            admin: true,
            botAdmin: true,
            group: true
        },
        code: async (ctx) => {
            const groupDb = ctx.db.group;
            if (ctx.args[0]?.toLowerCase() === "bot") {
                groupDb.mutebot = isMute;
                await groupDb.save();
                return await ctx.reply(ctx.format.info(isMute ? "Bot di-mute di grup ini." : "Bot di-unmute di grup ini."));
            }

            const target = await ctx.target(["quoted", "mentioned"]);
            if (!target.id)
                return await ctx.usage({
                    example: isMute ? "@6281234567891 8" : "@6281234567891",
                    notes: [
                        "Balas/quote pesan target.",
                        `Ketik: ${ctx.format.inlineCode(`${ctx.used.prefix + ctx.used.command} bot`)} untuk ${actionLabel} bot`
                    ]
                });
            if (ctx.helper.areJidsSameUser(target.id, ctx.me?.lid)) return await ctx.reply(ctx.format.info(`Ketik ${ctx.format.inlineCode(`${ctx.used.prefix + ctx.used.command} bot`)} untuk ${actionLabel} bot.`));
            if (await ctx.group().isOwner(target.id)) return await ctx.reply(ctx.format.info("Dia owner grup."));

            const muteList = groupDb.mute;
            if (isMute) {
                const {
                    valid,
                    days
                } = ctx.helper.parseDaysDuration(ctx.args[target.source === "quoted" ? 0 : 1]);
                if (!valid) return await ctx.reply(ctx.format.info("Durasi mute harus > 0 hari."));
                if (muteList.some(mute => ctx.helper.areJidsSameUser(mute.id, target.id))) return await ctx.reply(ctx.format.info("Sudah di-mute."));
                muteList.push({
                    id: target.id,
                    expiration: days ? Date.now() + days * 24 * 60 * 60 * 1000 : null
                });
                groupDb.mute = muteList;
                await groupDb.save();
                return await ctx.reply(ctx.format.info(days ? `Di-mute ${days} hari.` : "Di-mute permanen."));
            }

            const index = muteList.findIndex(mute => ctx.helper.areJidsSameUser(mute.id, target.id));
            if (index === -1) return await ctx.reply(ctx.format.info("Tidak ada di daftar mute."));
            muteList.splice(index, 1);
            groupDb.mute = muteList;
            await groupDb.save();
            await ctx.reply(ctx.format.info("Di-unmute."));
        }
    };
}

module.exports = [createMuteCommand({
    name: "mute",
    aliases: ["bungkam"],
    isMute: true
}), createMuteCommand({
    name: "unmute",
    isMute: false
})];