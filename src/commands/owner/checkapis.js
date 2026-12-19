import { listApis, request } from "../../lib/api.js";

export default {
    name: "checkapis",
    aliases: ["cekapi", "checkapi"],
    category: "owner",
    permissions: {
        owner: true
    },
    run: async ({
        m
    }) => {
        const apis = Object.values(listApis());
        const results = await Promise.all(apis.map(async (api) => {
            try {
                const res = await request.get(api.baseURL, {
                    timeout: 5000,
                    allowErrorStatus: true
                });
                const ok = res.status >= 200 && res.status < 500;
                return `- ${api.baseURL}: ${ok ? "OK" : "Error"} (${res.status})`;
            } catch (err) {
                return `- ${api.baseURL}: Offline (${err.status || "No response"})`;
            }
        }));

        await m.reply(results.join("\n"));
    }
};