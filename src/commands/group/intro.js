export default {
    name: "intro",
    category: "group",
    permissions: {
        botAdmin: true,
        group: true
    },
    run: async ({
        m,
        db
    }) => {
        const group = db.getGroup(m.chat);
        await m.reply(group.text?.intro || "Grup ini belum memiliki teks intro.");
    }
};