import { createUrl, request } from "../../lib/api.js";
import { requireUrl } from "../../lib/helpers.js";

export default {
    name: "bypassshortlink",
    aliases: ["bypasslink"],
    category: "tools",
    permissions: {
        premium: true
    },
    run: async ({
        m,
        args,
        prefix,
        command
    }) => {
        const url = await requireUrl(m, args[0], "https://bit.ly/example", {
            prefix,
            command
        });
        if (!url) return;

        const apiUrl = createUrl("omegatech", "/api/tools/all-bypass", {
            url
        });
        const res = await request.get(apiUrl);
        const result = res.data?.result;
        await m.reply(result || "Link tidak dapat dibypass.");
    }
};