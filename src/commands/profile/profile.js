import { getUserStatus, isOwner } from "../../lib/helpers.js";

export default {
    name: "profile",
    aliases: ["me", "prof", "profil"],
    category: "profile",
    run: async ({
        m,
        db,
        config
    }) => {
        const senderKey = m.senderLid || m.sender;
        const isOwnerUser = isOwner(senderKey, config.ownerJids, m.fromMe);
        const user = db.getUser(senderKey, m.pushName);
        const status = getUserStatus(user, isOwnerUser);
        await m.reply(`Status: ${status}\nAuto-download: ${user.autodl ? "Aktif" : "Nonaktif"}`);
    }
};