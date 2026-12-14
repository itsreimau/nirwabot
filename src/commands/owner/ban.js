const config = require("../../config");

const usage = {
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
        code: async (ctx) => {
            const target = await ctx.target();
            if (!target.id) return await ctx.usage(usage);
            const targetDb = ctx.getDb("users", target.id);
            targetDb.banned = banned;
            targetDb.save();
            const flag = ctx.flag({
                silent: {
                    type: "boolean",
                    short: "s",
                    default: false
                }
            });
            if (!flag.silent && !config.system.restrict) await ctx.sendMessage(target.id, ctx.format.info(targetMsg));
            await ctx.reply(ctx.format.info(replyMsg));
        }
    };
}

module.exports = [createBanCommand({
    name: "banuser",
    aliases: ["ban", "bu"],
    banned: true,
    targetMsg: "Anda dibanned owner.",
    replyMsg: "Berhasil banned."
}), createBanCommand({
    name: "unbanuser",
    aliases: ["ubu", "unban"],
    banned: false,
    targetMsg: "Anda diunbanned owner.",
    replyMsg: "Berhasil unban."
})];