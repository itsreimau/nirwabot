const config = require("../../config");

const chunkArray = (array, size) =>
    Array.from({
        length: Math.ceil(array.length / size)
    }, (_, index) => array.slice(index * size, index * size + size));

const prepareStickerPacks = (stickers, title, name, packId) => {
    const chunks = chunkArray(stickers.filter(sticker => !sticker.is_animated), 60);
    return chunks.map((chunk, index) => ({
        name: title,
        publisher: config.bot.name,
        description: `${name}${chunks.length > 1 ? ` (${index + 1}/${chunks.length})` : ""}`,
        cover: chunk[0]?.url,
        stickers: chunk.map(sticker => ({
            data: sticker.url,
            emojis: [sticker.emoji || "🌕"],
            id: packId
        }))
    }));
};

module.exports = {
    name: "telegramstickerdl",
    aliases: ["telegramsticker", "telesticker", "telestickerdl"],
    category: "downloader",
    useAxios: true,
    permissions: {
        premium: true
    },
    code: async (ctx) => {
        const url = await ctx.requireUrl("https://t.me/addstickers/reigalaxybllue");
        if (!url) return;
        const apiUrl = ctx.api.createUrl("nexray", "/tools/telegram-sticker", {
            url
        });
        const result = (await ctx.request.get(apiUrl)).data?.result;
        if (!Array.isArray(result?.sticker) || !result.sticker.length) return await ctx.reply(ctx.format.info(config.msg.notFound));
        const stickerPacks = prepareStickerPacks(result.sticker, result.title, result.name, ctx.msg.key.id);
        if (!stickerPacks.length) return await ctx.reply(ctx.format.info(config.msg.notFound));
        for (const stickerPack of stickerPacks)
            await ctx.reply({
                stickerPack
            }, {
                pack: config.sticker.packname,
                author: config.sticker.author
            });
    }
};