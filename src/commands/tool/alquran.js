module.exports = {
    name: "alquran",
    aliases: ["quran"],
    category: "tool",
    useAxios: true,
    code: async (ctx) => {
        const [surat, ayat] = ctx.args;
        if (!surat)
            return await ctx.usage({
                example: "21 35",
                notes: [
                    `Ketik: ${ctx.format.inlineCode(`${ctx.used.prefix + ctx.used.command} list`)} untuk daftar`
                ]
            });
        if (surat.toLowerCase() === "list") return await ctx.reply(await ctx.list.get(ctx, "alquran"));
        const surahNum = Number(surat);
        if (isNaN(surahNum) || surahNum < 1 || surahNum > 114) return await ctx.reply(ctx.format.info("Surah 1–114."));

        const apiUrl = ctx.api.createUrl("https://islami.api.akuari.my.id", "/alquran", {
            query: surahNum
        });
        const result = (await ctx.request.get(apiUrl)).data?.result;
        const verses = result?.verses || [];
        if (!verses.length) return await ctx.reply(ctx.format.info("Surah tidak ditemukan."));
        const formatVerses = (list) => list.map(vers =>
            `❖ ${ctx.format.bold("Ayat")}: ${vers.number}\n` +
            `${vers.text}\n` +
            ctx.format.italic(vers.translation_id)
        ).join("\n");
        if (ayat) {
            if (ayat.includes("-")) {
                const [startAyat, endAyat] = ayat.split("-").map(Number);
                if (isNaN(startAyat) || isNaN(endAyat) || startAyat < 1 || endAyat < startAyat) return await ctx.reply(ctx.format.info("Rentang ayat tidak valid."));
                const selectedVerses = verses.filter(vers => vers.number >= startAyat && vers.number <= endAyat);
                if (!selectedVerses.length) return await ctx.reply(ctx.format.info(`Ayat ${startAyat}-${endAyat} tidak ada.`));
                return await ctx.reply(
                    `${formatVerses(selectedVerses)}\n` +
                    "\n" +
                    `❖ ${ctx.format.bold("Surat")}: ${result.name}\n` +
                    `❖ ${ctx.format.bold("Arti")}: ${result.name_translations.id}`
                );
            }
            const singleAyat = Number(ayat);
            if (isNaN(singleAyat) || singleAyat < 1) return await ctx.reply(ctx.format.info("Ayat harus > 0."));
            const verse = verses.find(vers => vers.number === singleAyat);
            if (!verse) return await ctx.reply(ctx.format.info(`Ayat ${singleAyat} tidak ada.`));
            return await ctx.reply(
                `${verse.text}\n` +
                `${ctx.format.italic(verse.translation_id)}\n` +
                "\n" +
                `❖ ${ctx.format.bold("Surat")}: ${result.name}\n` +
                `❖ ${ctx.format.bold("Arti")}: ${result.name_translations.id}\n` +
                `❖ ${ctx.format.bold("Ayat")}: ${singleAyat}`
            );
        }
        await ctx.reply(
            `${formatVerses(verses)}\n\n` +
            `❖ ${ctx.format.bold("Surat")}: ${result.name}\n` +
            `❖ ${ctx.format.bold("Arti")}: ${result.name_translations.id}`
        );
    }
};