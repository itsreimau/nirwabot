const config = require("../../config");

module.exports = {
    name: "play",
    category: "downloader",
    useAxios: true,
    code: async (ctx) => {
        const flag = ctx.flag({
            index: {
                type: "string",
                short: "i",
                default: "0"
            },
            source: {
                type: "string",
                short: "s",
                default: "youtube"
            }
        });
        const input = await ctx.requireText("one last kiss - hikaru utada -i 8 -s spotify", {
            text: flag.input,
            allowQuoted: false,
            flags: {
                "-i <number>": "Indeks hasil",
                "-s <text>": "Sumber: spotify, youtube (default: youtube)"
            }
        });
        if (!input) return;

        const searchIndex = Math.max(0, Number(flag.index) || 0);
        const isSpotify = String(flag.source || "youtube").toLowerCase() === "spotify";

        const searchApiUrl = ctx.api.createUrl("zellrayy", isSpotify ? "/search/spotify" : "/search/youtube", {
            q: input
        });
        const searchResult = (await ctx.request.get(searchApiUrl)).data?.result?.[searchIndex];
        const trackUrl = isSpotify ? searchResult?.spotifyUrl : searchResult?.url;
        if (!trackUrl) return await ctx.reply(ctx.format.info(config.msg.notFound));

        await ctx.reply(
            `❖ ${ctx.format.bold("Judul")}: ${searchResult.title}\n` +
            `❖ ${ctx.format.bold("Artis")}: ${isSpotify ? searchResult.artist : (searchResult.channel?.name || "Unknown")}\n` +
            `❖ ${ctx.format.bold("URL")}: ${trackUrl}`
        );

        const downloadApiUrl = ctx.api.createUrl("nexray", isSpotify ? "/downloader/spotify" : "/downloader/ytmp3", {
            url: trackUrl
        });
        const downloadUrl = (await ctx.request.get(downloadApiUrl)).data?.result?.url;
        if (!downloadUrl) return await ctx.reply(ctx.format.info(config.msg.notFound));

        if (config.system.autoTypingOnCmd) await ctx.simulateTyping();
        await ctx.reply({
            audio: {
                url: downloadUrl
            },
            mimetype: "audio/mpeg"
        });
    }
};