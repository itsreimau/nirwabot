import { createUrl, request } from "../../lib/api.js";
import { bold, inlineCode } from "../../lib/format.js";
import { usage } from "../../lib/helpers.js";

const bibleBooks = [
    "Perjanjian Lama: Kej, Kel, Im, Bil, Ul, Yos, Hak, Rut, 1Sam, 2Sam, 1Raj, 2Raj, 1Taw, 2Taw, Ezr, Neh, Est, Ayb, Mzm, Ams, Pkh, Kid, Yes, Yer, Rat, Yeh, Dan, Hos, Yl, Am, Ob, Yun, Mi, Nah, Hab, Zef, Hag, Za, Mal",
    "Perjanjian Baru: Mat, Mrk, Luk, Yoh, Kis, Rm, 1Kor, 2Kor, Gal, Ef, Flp, Kol, 1Tes, 2Tes, 1Tim, 2Tim, Tit, Flm, Ibr, Yak, 1Ptr, 2Ptr, 1Yoh, 2Yoh, 3Yoh, Yud, Why",
].join("\n\n");

export default {
    name: "alkitab",
    aliases: ["bible"],
    category: "tools",
    run: async ({
        m,
        args,
        prefix,
        command
    }) => {
        const [passage, number] = args;
        if (!passage && !number)
            return await usage(m, {
                prefix,
                command,
                example: "ibr 9:27",
                notes: [`Ketik ${inlineCode(`${prefix}${command} list`)} untuk daftar singkatan kitab`]
            });

        if (passage?.toLowerCase() === "list") return await m.reply(bibleBooks);

        const apiUrl = createUrl("https://api-alkitab.vercel.app", "/api/passage", {
            passage,
            num: number
        });
        const res = await request.get(apiUrl);
        const result = res.data?.bible?.book;
        if (!result?.chapter?.verses?.length) return await m.reply("Ayat tidak ditemukan.");

        const text = result.chapter.verses.map(vers => `${bold("Ayat")} ${vers.number}: ${vers.text}`).join("\n");

        await m.reply(`${text}\n\n${bold("Kitab")}: ${result.name}\n${bold("Pasal")}: ${result.chapter.chap}`);
    }
};