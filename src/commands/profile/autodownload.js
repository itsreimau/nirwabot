export default {
    name: "autodownload",
    aliases: ["autodl"],
    category: "profile",
    run: async ({
        m,
        db
    }) => {
        const senderKey = m.senderLid || m.sender;
        const user = db.getUser(senderKey, m.pushName);
        user.autodl = !user.autodl;
        db.save();
        await m.reply(`Auto-download ${user.autodl ? "diaktifkan" : "dinonaktifkan"}.`);
    }
};