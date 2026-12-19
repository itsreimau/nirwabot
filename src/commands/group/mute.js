import { inlineCode } from "../../lib/format.js";
import { getTarget, isGroupOwner, isSameJid, parseDaysDuration, usage } from "../../lib/helpers.js";

function createMuteCommand({
    name,
    aliases,
    isMute
}) {
    const actionLabel = isMute ? "mute" : "unmute";

    return {
        name,
        ...(aliases ? {
            aliases
        } : {}),
        category: "group",
        permissions: {
            admin: true,
            botAdmin: true,
            group: true
        },
        run: async ({
            client,
            m,
            args,
            prefix,
            command,
            db,
            metadata
        }) => {
            const group = db.getGroup(m.chat);

            if (args[0]?.toLowerCase() === "bot") {
                group.mutebot = isMute;
                db.save();
                await m.reply(isMute ? "Bot di-mute di grup ini." : "Bot di-unmute di grup ini.");
                return;
            }

            const target = await getTarget(client, m, args, ["quoted", "mentioned"]);
            if (!target.id)
                return await usage(m, {
                    prefix,
                    command,
                    example: isMute ? "@6281234567891 7" : "@6281234567891",
                    notes: [
                        "Balas/quote pesan target atau tag target.",
                        `Ketik ${inlineCode(`${prefix}${command} bot`)} untuk ${actionLabel} bot.`,
                    ]
                });

            const creds = client.getCredentials?.();
            if (isSameJid(target.id, creds?.meLid) || isSameJid(target.id, creds?.meJid)) return await m.reply(`Ketik ${inlineCode(`${prefix}${command} bot`)} untuk ${actionLabel} bot.`);

            if (isGroupOwner(metadata, target.id)) return await m.reply("Tidak bisa memproses owner grup.");

            group.mute ||= [];
            if (isMute) {
                const durationArg = args[target.source === "quoted" ? 0 : 1];
                const {
                    valid,
                    days
                } = parseDaysDuration(durationArg);
                if (!valid) return await m.reply("Durasi mute harus lebih dari 0 hari.");
                if (group.mute.some(item => isSameJid(item.id, target.id))) return await m.reply("Pengguna sudah di-mute.");
                group.mute.push({
                    id: target.id,
                    expiration: days ? Date.now() + days * 24 * 60 * 60 * 1000 : null,
                });
                db.save();
                return await m.reply(days ? `Di-mute selama ${days} hari.` : "Di-mute permanen.");
            }

            const index = group.mute.findIndex(item => isSameJid(item.id, target.id));
            if (index === -1) return await m.reply("Pengguna tidak ada di daftar mute.");

            group.mute.splice(index, 1);
            db.save();
            await m.reply("Pengguna di-unmute.");
        }
    };
}

export default [createMuteCommand({
    name: "mute",
    aliases: ["bungkam"],
    isMute: true
}), createMuteCommand({
    name: "unmute",
    isMute: false
})];