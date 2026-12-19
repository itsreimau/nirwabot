export default {
    name: "link",
    aliases: ["gclink", "grouplink"],
    category: "group",
    permissions: {
        botAdmin: true,
        group: true
    },
    run: async ({
        client,
        m
    }) => {
        const code = await client.group.queryInviteCode(m.chat);
        await m.reply(`https://chat.whatsapp.com/${code}`);
    }
};