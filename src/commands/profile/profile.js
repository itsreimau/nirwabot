module.exports = {
    name: "profile",
    aliases: ["me", "prof", "profil"],
    category: "profile",
    code: async (ctx) => {
        const status = ctx.helper.getUserStatus(ctx, ctx.db.user);
        await ctx.reply(ctx.format.info(`Status Anda: ${status}`));
    }
};