import { request } from "../../lib/api.js";
import { requireUrl } from "../../lib/helpers.js";

export default {
    name: "fetch",
    aliases: ["f", "get"],
    category: "tools",
    run: async ({
        client,
        m,
        args,
        prefix,
        command,
        config
    }) => {
        const url = await requireUrl(m, args[0], "https://example.com", {
            prefix,
            command
        });
        if (!url) return;

        const res = await request.get(url, {
            responseType: "buffer",
            allowErrorStatus: true
        });

        const contentType = res.headers?.["content-type"] || "";
        const data = res.data;
        if (!data || !data.length) return await m.reply("Respon kosong.");

        if (/webp/.test(contentType))
            return await client.sendSticker(m.chat, data, m, {
                name: config.stickerPack,
                publisher: config.stickerAuthor
            });

        if (/image|video/.test(contentType))
            return await client.sendMedia(m.chat, data, "", m, {
                mimetype: contentType
            });

        if (/audio/.test(contentType))
            return await client.sendMedia(m.chat, data, "", m, {
                audio: true,
                mimetype: contentType
            });

        if (!/text|json|html|plain|xml|utf-8/i.test(contentType)) {
            let fileName = "file.bin";
            const cd = res.headers?.["content-disposition"];
            if (cd && /filename/i.test(cd)) {
                const match = cd.match(/filename[=*]?["']?([^"';]+)["']?/i);
                if (match?.[1]) fileName = match[1].trim();
            }
            return await client.sendMedia(m.chat, data, "", m, {
                document: true,
                fileName,
                mimetype: contentType || "application/octet-stream"
            });
        }

        const text = Buffer.from(data).toString("utf-8");
        await m.reply(text.slice(0, 65000) || "Respon kosong.");
    }
};