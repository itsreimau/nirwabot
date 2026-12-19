export default {
    name: "botgroup",
    aliases: ["botgc", "gcbot"],
    category: "info",
    run: async ({
        m,
        config
    }) => {
        await m.reply(config.botGroupLink || "Link grup bot belum diatur.");
    }
};