export default {
    name: "autoread",
    category: "owner",
    permissions: {
        owner: true
    },
    run: async ({
        m,
        db
    }) => {
        db.settings.autoRead = !db.settings.autoRead;
        db.save();
        await m.reply(`Auto-read ${db.settings.autoRead ? "diaktifkan" : "dinonaktifkan"}.`);
    }
};