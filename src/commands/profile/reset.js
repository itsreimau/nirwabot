export default {
    name: "reset",
    category: "profile",
    permissions: {
        private: true
    },
    run: async ({
        client,
        m,
        args,
        prefix,
        command,
        db
    }) => {
        const input = args[0]?.toLowerCase();
        const senderKey = m.senderLid || m.sender;

        if (input === "y") {
            db.resetUser(senderKey);
            return await m.reply("Data Anda direset.");
        }

        if (input === "n") return await m.reply("Reset dibatalkan.");

        await client.sendInteractive(m.chat, [{
            text: "Ya",
            id: `${prefix}${command} y`
        }, {
            text: "Tidak",
            id: `${prefix}${command} n`
        }], m, {
            text: "Reset data profil Anda? Data akan hilang permanen."
        }).catch(async () => await m.reply(`Reset data profil Anda? Ketik ${prefix}${command} y untuk lanjut.`));
    }
};