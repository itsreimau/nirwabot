module.exports = {
    name: "checkapis",
    aliases: ["cekapi", "checkapi"],
    category: "owner",
    permissions: {
        owner: true
    },
    code: async (ctx) => {
        const APIs = Object.values(ctx.api.listUrl());
        const results = await Promise.all(APIs.map(async (api) => {
            try {
                const response = await ctx.request.get(api.baseURL, {
                    timeout: 5000,
                    headers: {
                        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15"
                    }
                });
                return `❖ ${api.baseURL} ${response.status >= 200 && response.status < 500 ? ">ᴗ<" : "•︵•"} (${response.status})`;
            } catch (error) {
                const status = error.response?.status;
                return `❖ ${api.baseURL} •︵• (${status || "Tidak ada respon"})`;
            }
        }));
        await ctx.reply(results.join("\n"));
    }
};