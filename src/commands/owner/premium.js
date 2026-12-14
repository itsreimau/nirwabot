const config = require("../../config");

const usage = {
    example: "@6281234567891 8 -s",
    notes: ["Balas/quote pesan target."],
    flags: {
        "-s": "Diam, tanpa notifikasi"
    }
};

function createPremiumCommand({
    name,
    aliases,
    isAdd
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
            const {
                valid,
                days
            } = ctx.helper.parseDaysDuration(ctx.args[target.source === "quoted" ? 0 : 1]);
            if (isAdd && !valid) return await ctx.reply(ctx.format.info("Durasi premium harus > 0 hari."));
            const flag = ctx.flag({
                silent: {
                    type: "boolean",
                    short: "s",
                    default: false
                }
            });
            const targetDb = ctx.getDb("users", target.id);
            targetDb.premium = isAdd;
            targetDb.premiumExpiration = isAdd && days ? Date.now() + (days * 24 * 60 * 60 * 1000) : null;
            targetDb.save();
            const userMsg = !isAdd ? "Premium Anda dicabut owner." : (days ? `Anda premium ${days} hari dari owner.` : "Anda premium selamanya dari owner.");
            const replyMsg = !isAdd ? "Premium dicabut." : (days ? `Premium ${days} hari ditambahkan.` : "Premium selamanya ditambahkan.");
            if (!flag.silent && !config.system.restrict) await ctx.sendMessage(target.id, ctx.format.info(userMsg));
            await ctx.reply(ctx.format.info(replyMsg));
        }
    };
}

module.exports = [createPremiumCommand({
    name: "addpremiumuser",
    aliases: ["addpremuser", "addprem", "apu"],
    isAdd: true
}), createPremiumCommand({
    name: "delpremiumuser",
    aliases: ["delpremuser", "delprem", "dpu"],
    isAdd: false
})];