import { Utilities } from "@itsliaaa/starforge";
import { formatDuration, inlineCode } from "../../lib/format.js";
import { calculateDelays, detectMedia, downloadMedia, getBroadcastableGroups, requireText, usage } from "../../lib/helpers.js";

async function editStatus(client, m, sent, text) {
    if (!sent?.id) return;
    const creds = client.getCredentials?.();
    await client.message.send(m.chat, text, {
        editKey: {
            id: sent.id,
            participant: m.isGroup ? creds?.meLid || creds?.meJid : undefined
        },
    }).catch(() => {});
}

async function handleBlacklist(m, db) {
    if (!m.isGroup) return await m.reply("Hanya di grup.");
    const blacklist = db.settings.blacklistBroadcast;
    const idx = blacklist.indexOf(m.chat);
    if (idx > -1) {
        blacklist.splice(idx, 1);
        db.save();
        return await m.reply("Grup dihapus dari blacklist broadcast.");
    }
    blacklist.push(m.chat);
    db.save();
    await m.reply("Grup ditambahkan ke blacklist broadcast.");
}

async function runBroadcast(client, m, groupJids, sendToGroup) {
    const {
        delays,
        duration
    } = calculateDelays(groupJids.length);
    const waitMsg = await m.reply(`Mengirim ke ${groupJids.length} grup, estimasi ${formatDuration(duration)}.`);

    let sentCount = 0;
    for (let i = 0; i < groupJids.length; i++) {
        try {
            await sendToGroup(groupJids[i]);
            sentCount++;
            await editStatus(client, m, waitMsg, `Terkirim ke ${sentCount}/${groupJids.length} grup.`);
        } catch {}
        if (i < groupJids.length - 1) await Utilities.delay(delays[i]);
    }

    await editStatus(client, m, waitMsg, `Selesai. Terkirim ke ${sentCount}/${groupJids.length} grup.`);
}

export default [{
    name: "broadcastgc",
    aliases: ["bc", "bcht", "bcgc", "broadcast"],
    category: "owner",
    permissions: {
        owner: true,
        restrict: true
    },
    run: async ({
        client,
        m,
        args,
        text,
        prefix,
        command,
        db,
        config
    }) => {
        const input = await requireText(m, text, "halo, dunia!", {
            prefix,
            command,
            notes: [`Ketik ${inlineCode(`${prefix}${command} blacklist`)} untuk toggle blacklist grup`]
        });
        if (!input) return;

        if (args[0]?.toLowerCase() === "blacklist") return await handleBlacklist(m, db);

        const groups = await getBroadcastableGroups(client, db.settings.blacklistBroadcast);
        const groupJids = groups.map(g => g.jid);
        if (!groupJids.length) return await m.reply("Tidak ada grup target.");

        const isHidetag = command === "bcht";
        await runBroadcast(client, m, groupJids, async (groupJid) => {
            if (isHidetag) {
                const meta = await client.group.queryGroupMetadata(groupJid).catch(() => null);
                const mentions = (meta?.participants || []).map(p => p.lid || p.jid).filter(Boolean);
                return await client.sendText(groupJid, input, null, {
                    mentions
                });
            }

            await client.sendInteractive(groupJid, [{
                text: "Owner",
                id: `${prefix}owner`
            }, {
                text: "Donasi",
                id: `${prefix}donate`
            }], null, {
                media: config.botThumbnail,
                text: input,
                footer: config.botName
            }).catch(async () => await client.sendText(groupJid, input));
        });
    }
}, {
    name: "broadcastgcsw",
    aliases: ["bcgcsw", "bcswgc"],
    category: "owner",
    permissions: {
        owner: true,
        restrict: true
    },
    run: async ({
        client,
        m,
        args,
        text,
        prefix,
        command,
        db,
        config
    }) => {
        const input = (text || "").trim() || (m.quoted?.text || "").trim();
        const mediaType = detectMedia(m, ["image", "video"]);

        if (!input && !mediaType)
            return await usage(m, {
                prefix,
                command,
                example: "halo, dunia!",
                notes: [`Ketik ${inlineCode(`${prefix}${command} blacklist`)} untuk toggle blacklist grup`]
            });

        if (args[0]?.toLowerCase() === "blacklist") return await handleBlacklist(m, db);

        const groups = await getBroadcastableGroups(client, db.settings.blacklistBroadcast);
        const groupJids = groups.map(g => g.jid);
        if (!groupJids.length) return await m.reply("Tidak ada grup target.");

        const buffer = mediaType ? await downloadMedia(client, m) : null;
        if (mediaType && !buffer) return await m.reply("Gagal mengunduh media.");

        const opts = {
            groupStatus: true,
            closeFriends: {
                name: config.botName,
                emoji: "🏷️"
            }
        };

        await runBroadcast(client, m, groupJids, async (groupJid) => {
            if (mediaType && buffer) await client.sendMedia(groupJid, buffer, input, null, null, opts);
            else await client.sendText(groupJid, input, null, null, opts);
        });
    }
}];