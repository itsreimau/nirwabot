import { Utilities } from "@itsliaaa/starforge";
import { inlineCode } from "../../lib/format.js";
import { calculateDelays, getBroadcastableGroups, requireText } from "../../lib/helpers.js";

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

export default {
    name: "label",
    aliases: ["tag"],
    category: "owner",
    permissions: {
        owner: true
    },
    run: async ({
        client,
        m,
        text,
        prefix,
        command
    }) => {
        const input = await requireText(m, text, "bot wangsaf", {
            prefix,
            command,
            allowQuoted: false
        });
        if (!input) return;

        if (input.length > 30) return await m.reply("Maksimal 30 karakter.");

        const groups = await getBroadcastableGroups(client);
        const groupJids = groups.map(g => g.jid);
        if (!groupJids.length) return await m.reply("Tidak ada grup yang ditemukan.");

        const waitMsg = await m.reply("Tunggu...");
        const {
            delays
        } = calculateDelays(groupJids.length);
        let updatedCount = 0;

        for (let i = 0; i < groupJids.length; i++) {
            try {
                await client.updateMemberLabel(groupJids[i], input);
                updatedCount++;
                await editStatus(client, m, waitMsg, `Label diubah ke ${inlineCode(input)} di ${updatedCount}/${groupJids.length} grup.`);
            } catch {}
            if (i < groupJids.length - 1) await Utilities.delay(delays[i]);
        }

        await editStatus(client, m, waitMsg, `Selesai. Label diubah ke ${inlineCode(input)} di ${updatedCount}/${groupJids.length} grup.`);
    }
};