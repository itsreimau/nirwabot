const config = require("../../../runtime/config");

const usage = {
    example: "@6281234567891 -s",
    notes: ["Balas/quote pesan target."],
    flags: {
        "-s": "Diam, tanpa notifikasi"
    }
};

module.exports = [{
    name: "banuser",
    aliases: ["ban", "bu"],
    category: "owner",
    permissions: {
        owner: true
    },
    code: async (ctx) => {
        const target = await ctx.target();
        if (!target.id) return await ctx.usage(usage);
        const targetDb = ctx.getDb("users", target.id);
        targetDb.banned = true;
        targetDb.save();
        const flag = ctx.flag({
            silent: {
                type: "boolean",
                short: "s",
                default: false
            }
        });
        if (!flag.silent && !config.system.restrict) await ctx.sendMessage(target.id, ctx.format.info("Anda dibanned owner."));
        await ctx.reply(ctx.format.info("Berhasil banned."));
    }
}, {
    name: "unbanuser",
    aliases: ["ubu", "unban"],
    category: "owner",
    permissions: {
        owner: true
    },
    code: async (ctx) => {
        const target = await ctx.target();
        if (!target.id) return await ctx.usage(usage);
        const targetDb = ctx.getDb("users", target.id);
        targetDb.banned = false;
        targetDb.save();
        const flag = ctx.flag({
            silent: {
                type: "boolean",
                short: "s",
                default: false
            }
        });
        if (!flag.silent && !config.system.restrict) await ctx.sendMessage(target.id, ctx.format.info("Anda diunbanned owner."));
        await ctx.reply(ctx.format.info("Berhasil unban."));
    }
}];