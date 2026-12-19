import { loadEnvFile } from "node:process";
loadEnvFile();
import { WaClient, createStore } from "zapo-js";
import { createSqliteStore } from "@zapo-js/store-sqlite";
import { Utilities, createMediaProcessor, createSerializer, encodeQR, extendSocket } from "@itsliaaa/starforge";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import util from "node:util";
import { createDatabase } from "./db.js";
import { createMessageHandler, handleGroupEvent, loadCommands } from "./handler.js";
import { formatDuration } from "./lib/format.js";
import { syncOwnerLids } from "./lib/helpers.js";

const config = {
    botName: process.env.BOT_NAME || "NirWABot",
    ownerName: process.env.OWNER_NAME || "Owner",
    ownerJids: (process.env.OWNER_JIDS || "").split(",").map(s => s.trim()).filter(Boolean),
    botPhone: (process.env.BOT_PHONE || "").replace(/\D/g, ""),
    timeZone: process.env.TIMEZONE || "Asia/Jakarta",
    botThumbnail: process.env.BOT_THUMBNAIL || "https://picsum.photos/1280/720",
    botGroupJid: process.env.BOT_GROUP_JID || "",
    botGroupLink: process.env.BOT_GROUP_LINK || "",
    stickerPack: process.env.STICKER_PACK || "",
    stickerAuthor: process.env.STICKER_AUTHOR || "",
    cooldownMs: Number(process.env.COOLDOWN_MS ?? 5000),
    unavailableAtNight: process.env.UNAVAILABLE_AT_NIGHT === "true",
    restrict: process.env.RESTRICT === "true",
    selfReply: process.env.SELF_REPLY !== "false",
    readyAt: Date.now()
};

if (!process.env.TZ) process.env.TZ = config.timeZone;

const resolvedTempPath = resolve("temp");
mkdirSync(resolvedTempPath, {
    recursive: true
});

const resolvedAuthPath = resolve("data/auth.sqlite");
mkdirSync(dirname(resolvedAuthPath), {
    recursive: true
});

const store = createStore({
    backends: {
        sqlite: createSqliteStore({
            path: resolvedAuthPath
        })
    },
    providers: {
        auth: "sqlite",
        signal: "sqlite",
        preKey: "sqlite",
        session: "sqlite",
        identity: "sqlite",
        senderKey: "sqlite",
        appState: "sqlite",
        privacyToken: "sqlite",
        messages: "sqlite",
        threads: "sqlite",
        contacts: "sqlite"
    }
});

const processor = createMediaProcessor();

const client = new WaClient({
    store,
    sessionId: "main",
    media: {
        processor
    }
});

extendSocket(client, {
    messageIdPrefix: "N1RW4B0T",
    simulatePresence: true
});

const serialize = createSerializer(client);
const db = await createDatabase("data/database.sqlite");
const registry = await loadCommands(resolve("src/commands"));
const onMessage = createMessageHandler({
    client,
    db,
    config,
    registry
});

let isShuttingDown = false;
let reconnectAttempts = 0;
let pairingRequested = false;

client.on("auth_qr", ({
    qr
}) => {
    if (config.botPhone) return;
    const {
        getAscii
    } = encodeQR(qr);
    console.log(`Scan QR Code untuk ${config.botName}:`);
    console.log(getAscii());
});

client.on("auth_pairing_required", async () => {
    if (!config.botPhone || pairingRequested) return;
    pairingRequested = true;
    try {
        const code = await client.auth.requestPairingCode(config.botPhone);
        const formatted = code.match(/.{1,4}/g)?.join("-") || code;
        console.log(`Pairing Code (${config.botPhone}): ${formatted}`);
    } catch (error) {
        pairingRequested = false;
        console.error("[auth] Gagal meminta pairing code:", error.message);
    }
});

client.on("auth_paired", ({
    credentials
}) => console.log(`[auth] Berhasil terhubung sebagai ${credentials.meJid}`));

client.on("connection", async (event) => {
    if (event.status === "open") {
        reconnectAttempts = 0;
        pairingRequested = false;
        config.readyAt ||= Date.now();

        const creds = client.getCredentials();
        console.log(`[ready] ${config.botName} aktif (${creds?.meJid || creds?.meLid || "connected"})`);

        config.ownerJids = await syncOwnerLids(client, config.ownerJids).catch(() => config.ownerJids);

        if (config.botGroupJid && !config.botGroupLink) {
            const code = await client.group.queryInviteCode(config.botGroupJid).catch(() => null);
            if (code) config.botGroupLink = `https://chat.whatsapp.com/${code}`;
        }

        const restartInfo = db.settings.restart;
        if (restartInfo?.chat && restartInfo?.timestamp) {
            if (restartInfo.readyAt) config.readyAt = restartInfo.readyAt;
            const elapsed = formatDuration(Date.now() - restartInfo.timestamp);
            await client.sendText(restartInfo.chat, `Restart selesai dalam ${elapsed}.`).catch(() => {});
            db.settings.restart = null;
            db.save();
        }
        return;
    }

    if (event.status === "close") {
        if (isShuttingDown) return;
        if (event.isLogout) return console.warn("[connection] Sesi logout. Hapus data auth dan scan ulang.");

        reconnectAttempts += 1;
        const delayMs = Math.min(2000 * 1.5 ** (reconnectAttempts - 1), 30_000);
        console.warn(`[connection] Terputus (${event.reason}). Reconnect dalam ${(delayMs / 1000).toFixed(1)}s (#${reconnectAttempts})...`);
        await Utilities.delay(delayMs);
        if (!isShuttingDown) client.connect().catch(error => console.error("[connection] Reconnect gagal:", error.message));
    }
});

client.on("message", async (raw) => {
    try {
        const m = await serialize(raw);
        await onMessage(m);
    } catch (error) {
        console.error("[message] Serialize/handle error:", util.format(error));
    }
});

client.on("group", async (event) => {
    if (event.action !== "add" && event.action !== "remove") return;
    const groupJid = event.groupJid || event.chatJid;
    const type = event.action === "add" ? "join" : "leave";
    for (const p of event.participants || []) {
        const participantJid = p.jid || p.lidJid || p.phoneJid;
        if (!participantJid) continue;
        await handleGroupEvent({
            client,
            db,
            config,
            groupJid,
            participantJid,
            type
        }).catch(() => {});
    }
});

client.on("call", async (event) => {
    if (event.type === "offer" && event.callId && event.callCreatorJid) await client.rejectCall(event.callId, event.callCreatorJid).catch(() => {});
});

async function shutdown(signal) {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`[system] Menerima ${signal}, menutup koneksi...`);
    try {
        await db.close();
    } catch (error) {
        console.error("[db] Close error:", error.message);
    }
    try {
        await client.disconnect();
    } catch {}
    process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("unhandledRejection", (reason) => console.error("[unhandledRejection]", util.format(reason)));
process.on("uncaughtException", (error) => console.error("[uncaughtException]", util.format(error)));

console.log(`[start] Menghubungkan ${config.botName}...`);
await client.connect();