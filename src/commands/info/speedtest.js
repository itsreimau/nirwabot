import { bold, formatDuration, formatSize } from "../../lib/format.js";

export default {
    name: "speedtest",
    aliases: ["speed"],
    category: "info",
    run: async ({
        m
    }) => {
        await m.reply("Menguji kecepatan jaringan...");

        const t0 = performance.now();
        await fetch("https://speed.cloudflare.com/__down?bytes=0", {
            signal: AbortSignal.timeout(10_000)
        });
        const latencyMs = performance.now() - t0;

        const downBytes = 10_000_000;
        const d0 = performance.now();
        const downRes = await fetch(`https://speed.cloudflare.com/__down?bytes=${downBytes}`, {
            signal: AbortSignal.timeout(20_000)
        });
        const downBuf = await downRes.arrayBuffer();
        const downSec = Math.max(0.001, (performance.now() - d0) / 1000);
        const downBps = downBuf.byteLength / downSec;

        const upPayload = new Uint8Array(2_000_000);
        const u0 = performance.now();
        await fetch("https://speed.cloudflare.com/__up", {
            method: "POST",
            body: upPayload,
            signal: AbortSignal.timeout(20_000)
        });
        const upSec = Math.max(0.001, (performance.now() - u0) / 1000);
        const upBps = upPayload.byteLength / upSec;

        await m.reply(
            [
                `${bold("Latency")}: ${formatDuration(latencyMs, ["milidetik"])}`,
                `${bold("Download")}: ${formatSize(downBps, true)}`,
                `${bold("Upload")}: ${formatSize(upBps, true)}`
            ].join("\n")
        );
    }
};