const { SpeedTestService } = require("@ginkohub/speedtest-js");

module.exports = {
    name: "speedtest",
    aliases: ["speed"],
    category: "information",
    code: async (ctx) => {
        const speedtestMsg = await ctx.reply(ctx.format.info("Memulai speedtest..."));
        const updateStatus = async (text) => {
            if (speedtestMsg?.key) await ctx.edit(text, speedtestMsg.key);
        };
        await updateStatus(ctx.format.info("Ambil info client..."));
        const service = new SpeedTestService();
        await service.fetchClientInfo();
        await updateStatus(ctx.format.info("Cari server terbaik..."));
        const bestServer = await service.findBestServer();
        await updateStatus(ctx.format.info("Uji latency..."));
        const latencySpeed = (await service.testLatency(bestServer, 5)).latency;
        await updateStatus(ctx.format.info("Uji download..."));
        const downloadSpeed = await service.testDownload(bestServer, null, {
            threads: 4,
            duration: 10000
        });
        await updateStatus(ctx.format.info("Uji upload..."));
        const uploadSpeed = await service.testUpload(bestServer, null, {
            duration: 10000
        });
        const summary = `❖ ${ctx.format.bold("Latency")}: ${ctx.format.convertMsToDuration(latencySpeed)}\n` +
            `❖ ${ctx.format.bold("Download")}: ${ctx.format.formatSize(downloadSpeed, true)}\n` +
            `❖ ${ctx.format.bold("Upload")}: ${ctx.format.formatSize(uploadSpeed, true)}`;
        if (speedtestMsg?.key) await ctx.edit(summary, speedtestMsg.key);
        else await ctx.reply(summary);
    }
};