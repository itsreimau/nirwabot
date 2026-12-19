import { createUrl, request } from "../../lib/api.js";
import { bold, inlineCode, italic } from "../../lib/format.js";
import { usage } from "../../lib/helpers.js";

const surahNames = ["1. Al-Fatihah", "2. Al-Baqarah", "3. Ali Imran", "4. An-Nisa", "5. Al-Maidah", "6. Al-Anam", "7. Al-Araf", "8. Al-Anfal", "9. At-Taubah", "10. Yunus", "11. Hud", "12. Yusuf", "13. Ar-Rad", "14. Ibrahim", "15. Al-Hijr", "16. An-Nahl", "17. Al-Isra", "18. Al-Kahf", "19. Maryam", "20. Taha", "21. Al-Anbiya", "22. Al-Hajj", "23. Al-Muminun", "24. An-Nur", "25. Al-Furqan", "26. Asy-Syuara", "27. An-Naml", "28. Al-Qasas", "29. Al-Ankabut", "30. Ar-Rum", "31. Luqman", "32. As-Sajdah", "33. Al-Ahzab", "34. Saba", "35. Fatir", "36. Yasin", "37. As-Saffat", "38. Sad", "39. Az-Zumar", "40. Gafir", "41. Fussilat", "42. Asy-Syura", "43. Az-Zukhruf", "44. Ad-Dukhan", "45. Al-Jasiyah", "46. Al-Ahqaf", "47. Muhammad", "48. Al-Fath", "49. Al-Hujurat", "50. Qaf", "51. Az-Zariyat", "52. At-Tur", "53. An-Najm", "54. Al-Qamar", "55. Ar-Rahman", "56. Al-Waqiah", "57. Al-Hadid", "58. Al-Mujadalah", "59. Al-Hasyr", "60. Al-Mumtahanah", "61. As-Saff", "62. Al-Jumuah", "63. Al-Munafiqun", "64. At-Tagabun", "65. At-Talaq", "66. At-Tahrim", "67. Al-Mulk", "68. Al-Qalam", "69. Al-Haqqah", "70. Al-Maarij", "71. Nuh", "72. Al-Jinn", "73. Al-Muzzammil", "74. Al-Muddassir", "75. Al-Qiyamah", "76. Al-Insan", "77. Al-Mursalat", "78. An-Naba", "79. An-Naziat", "80. Abasa", "81. At-Takwir", "82. Al-Infitar", "83. Al-Mutaffifin", "84. Al-Insyiqaq", "85. Al-Buruj", "86. At-Tariq", "87. Al-Ala", "88. Al-Gasyiyah", "89. Al-Fajr", "90. Al-Balad", "91. Asy-Syams", "92. Al-Lail", "93. Ad-Duha", "94. Asy-Syarh", "95. At-Tin", "96. Al-Alaq", "97. Al-Qadr", "98. Al-Bayyinah", "99. Az-Zalzalah", "100. Al-Adiyat", "101. Al-Qariah", "102. At-Takasur", "103. Al-Asr", "104. Al-Humazah", "105. Al-Fil", "106. Quraisy", "107. Al-Maun", "108. Al-Kausar", "109. Al-Kafirun", "110. An-Nasr", "111. Al-Lahab", "112. Al-Ikhlas", "113. Al-Falaq", "114. An-Nas"];

export default {
    name: "alquran",
    aliases: ["quran"],
    category: "tools",
    run: async ({
        m,
        args,
        prefix,
        command
    }) => {
        const [surat, ayat] = args;
        if (!surat)
            return await usage(m, {
                prefix,
                command,
                example: "21 35",
                notes: [`Ketik ${inlineCode(`${prefix}${command} list`)} untuk daftar surat`]
            });

        if (surat.toLowerCase() === "list") return await m.reply(surahNames.join("\n"));

        const surahNum = Number(surat);
        if (Number.isNaN(surahNum) || surahNum < 1 || surahNum > 114) return await m.reply("Nomor surat harus antara 1 sampai 114.");

        const apiUrl = createUrl("https://islami.api.akuari.my.id", "/alquran", {
            query: surahNum
        });
        const res = await request.get(apiUrl);
        const result = res.data?.result;
        const verses = result?.verses || [];
        if (!verses.length) return await m.reply("Surat tidak ditemukan.");

        const formatVerses = (list) => list.map(v => `${bold("Ayat")} ${v.number}:\n${v.text}\n${italic(v.translation_id)}`).join("\n\n");

        if (ayat) {
            if (ayat.includes("-")) {
                const [startAyat, endAyat] = ayat.split("-").map(Number);
                if (Number.isNaN(startAyat) || Number.isNaN(endAyat) || startAyat < 1 || endAyat < startAyat) return await m.reply("Rentang ayat tidak valid.");
                const selected = verses.filter(v => v.number >= startAyat && v.number <= endAyat);
                if (!selected.length) return await m.reply(`Ayat ${startAyat}-${endAyat} tidak ditemukan.`);
                return await m.reply(`${formatVerses(selected)}\n\n${bold("Surat")}: ${result.name}\n${bold("Arti")}: ${result.name_translations.id}`);
            }

            const singleAyat = Number(ayat);
            if (Number.isNaN(singleAyat) || singleAyat < 1) return await m.reply("Nomor ayat harus lebih dari 0.");
            const verse = verses.find(v => v.number === singleAyat);
            if (!verse) return await m.reply(`Ayat ${singleAyat} tidak ditemukan.`);
            return await m.reply(
                `${verse.text}\n${italic(verse.translation_id)}\n\n` +
                `${bold("Surat")}: ${result.name}\n` +
                `${bold("Arti")}: ${result.name_translations.id}\n` +
                `${bold("Ayat")}: ${singleAyat}`
            );
        }

        await m.reply(`${formatVerses(verses)}\n\n${bold("Surat")}: ${result.name}\n${bold("Arti")}: ${result.name_translations.id}`);
    }
};