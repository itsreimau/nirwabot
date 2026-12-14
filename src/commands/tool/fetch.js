const config = require("../../config");

module.exports = {
    name: "fetch",
    aliases: ["f", "get"],
    category: "tool",
    code: async (ctx) => {
        const url = await ctx.requireUrl("https://itsreimau.is-a.dev");
        if (!url) return;
        const response = await ctx.request.get(url, {
            responseType: "arraybuffer",
            validateStatus: () => true
        });
        const contentType = response?.headers?.["content-type"] || "";
        const data = response?.data;
        if (!data) return await ctx.reply(ctx.format.info(config.msg.notFound));
        if (/webp/.test(contentType)) {
            await ctx.reply({
                sticker: data
            }, {
                pack: config.sticker.packname,
                author: config.sticker.author
            });
        } else if (/image/.test(contentType)) {
            await ctx.reply({
                image: data,
                mimetype: contentType
            });
        } else if (/video/.test(contentType)) {
            await ctx.reply({
                video: data,
                mimetype: contentType
            });
        } else if (/audio/.test(contentType)) {
            await ctx.reply({
                audio: data,
                mimetype: contentType
            });
        } else if (!/text|json|html|plain|utf-8/i.test(contentType)) {
            let fileName = "";
            const contentDisposition = response?.headers?.["content-disposition"];
            if (contentDisposition && /filename/i.test(contentDisposition)) {
                const match = contentDisposition.match(/filename[=*]?["']?(.*?)["']?[;]?$/i);
                fileName = match?.[1]?.replace(/["';]/g, "") || "";
            }
            await ctx.reply({
                document: data,
                fileName,
                mimetype: contentType
            });
        } else {
            const text = Buffer.from(data).toString("utf-8");
            await ctx.reply(text || ctx.format.info(config.msg.notFound));
        }
    }
};