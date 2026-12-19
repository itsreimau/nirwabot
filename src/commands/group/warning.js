import { getTarget, isGroupOwner, isSameJid, usage } from "../../lib/helpers.js";

export default [{
    name: "warning",
    aliases: ["warn"],
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true,
        restrict: true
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
        const target = await getTarget(client, m, args, ["quoted", "mentioned"]);
        if (!target.id)
            return await usage(m, {
                prefix,
                command,
                example: "@6281234567891",
                notes: ["Balas/quote pesan target atau tag target."],
            });

        const creds = client.getCredentials?.();
        if (isSameJid(target.id, creds?.meLid) || isSameJid(target.id, creds?.meJid)) return await m.reply("Tidak bisa warning bot.");
        if (isGroupOwner(metadata, target.id)) return await m.reply("Tidak bisa warning owner grup.");

        const group = db.getGroup(m.chat);
        group.warnings ||= [];
        const maxWarnings = group.maxWarnings || 3;
        const existing = group.warnings.find(w => isSameJid(w.id, target.id));

        let count;
        if (existing) {
            existing.count += 1;
            count = existing.count;
        } else {
            count = 1;
            group.warnings.push({
                id: target.id,
                count
            });
        }
        db.save();

        if (count >= maxWarnings) {
            await client.group.removeParticipants(m.chat, [target.id]);
            group.warnings = group.warnings.filter(w => !isSameJid(w.id, target.id));
            db.save();
            return await m.reply(`Mencapai batas warning (${count}/${maxWarnings}). Dikeluarkan.`);
        }

        await m.reply(`Warning ${count}/${maxWarnings}.`);
    }
}, {
    name: "unwarning",
    aliases: ["unwarn"],
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true,
        restrict: true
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
        const target = await getTarget(client, m, args, ["quoted", "mentioned"]);
        if (!target.id)
            return await usage(m, {
                prefix,
                command,
                example: "@6281234567891",
                notes: ["Balas/quote pesan target atau tag target."],
            });

        const creds = client.getCredentials?.();
        if (isSameJid(target.id, creds?.meLid) || isSameJid(target.id, creds?.meJid)) return await m.reply("Tidak bisa unwarning bot.");
        if (isGroupOwner(metadata, target.id)) return await m.reply("Tidak bisa unwarning owner grup.");

        const group = db.getGroup(m.chat);
        group.warnings ||= [];
        const maxWarnings = group.maxWarnings || 3;
        const idx = group.warnings.findIndex(w => isSameJid(w.id, target.id));

        if (idx === -1 || (group.warnings[idx].count || 0) <= 0) {
            if (idx !== -1) {
                group.warnings.splice(idx, 1);
                db.save();
            }
            return await m.reply("Pengguna tidak memiliki warning.");
        }

        const nextCount = group.warnings[idx].count - 1;
        if (nextCount <= 0) group.warnings.splice(idx, 1);
        else group.warnings[idx].count = nextCount;
        db.save();

        await m.reply(`Warning ${nextCount}/${maxWarnings}.`);
    }
}];