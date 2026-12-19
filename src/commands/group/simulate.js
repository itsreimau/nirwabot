import { handleGroupEvent } from "../../handler.js";
import { inlineCode } from "../../lib/format.js";
import { requireText } from "../../lib/helpers.js";

export default {
    name: "simulate",
    aliases: ["sim"],
    category: "group",
    permissions: {
        botAdmin: true,
        group: true
    },
    run: async ({
        client,
        m,
        text,
        prefix,
        command,
        db,
        config
    }) => {
        const input = await requireText(m, text, "join", {
            prefix,
            command,
            allowQuoted: false,
            notes: [`Gunakan ${inlineCode("leave")} untuk simulasi keluar`]
        });
        if (!input) return;

        const actionMap = {
            j: "join",
            join: "join",
            l: "leave",
            leave: "leave"
        };

        const action = actionMap[input.toLowerCase()];
        if (!action) return await m.reply(`Simulasi "${input}" tidak valid.`);

        await handleGroupEvent({
            client,
            db,
            config,
            groupJid: m.chat,
            participantJid: m.senderLid || m.sender,
            type: action,
            simulate: true
        });
    }
};