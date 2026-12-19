import { listApis } from "../../lib/api.js";

export default {
    name: "listapis",
    aliases: ["listapi"],
    category: "info",
    run: async ({
        m
    }) => {
        const apis = listApis();
        const lines = Object.entries(apis).map(([name, info]) => `- ${name}: ${info.baseURL}`);
        await m.reply(lines.join("\n"));
    }
};