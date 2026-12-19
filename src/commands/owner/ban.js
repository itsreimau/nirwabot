import { getTarget, parseFlag, usage } from "../../lib/helpers.js";

const usageOpts = {
    example: "@6281234567891 -s",
    notes: ["Balas/quote pesan target."],
    flags: {
        "-s": "Diam, tanpa notifikasi"
    }
};

function createBanCommand({
    name,
    aliases,
    banned,
    targetMsg,
    replyMsg
}) {
    return {
        name,
        aliases,
        category: "owner",
        permissions: {
            owner: true
        },
        run: async ({
            client,
            m,
            args,
            text,
            prefix,
            command,
            db,
            config
        }) => {
            const target = await getTarget(client, m, args);
            if (!target.id)
                return await usage(m, {
                    prefix,
                    command,
                    ...usageOpts
                });

            const targetUser = db.getUser(target.id);
            targetUser.banned = banned;
            db.save();

            const flag = parseFlag(text, {
                silent: {
                    type: "boolean",
                    short: "s",
                    default: false
                }
            });

            if (!flag.silent && !config.restrict) await client.sendText(target.id, targetMsg).catch(() => {});

            await m.reply(replyMsg);
        }
    };
}

export default [createBanCommand({
    name: "banuser",
    aliases: ["ban", "bu"],
    banned: true,
    targetMsg: "Anda dibanned oleh owner.",
    replyMsg: "User berhasil dibanned."
}), createBanCommand({
    name: "unbanuser",
    aliases: ["ubu", "unban"],
    banned: false,
    targetMsg: "Anda diunbanned oleh owner.",
    replyMsg: "User berhasil diunban."
})];