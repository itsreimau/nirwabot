const config = require("../../config");

module.exports = [{
    name: "listbanuser",
    aliases: ["listban", "listbanned", "listbanneduser"],
    category: "owner",
    permissions: {
        owner: true
    },
    code: async (ctx) => {
        const users = ctx.db.users.getMany(user => user.banned);
        const mentions = users.map(user => user.id);
        const text = users.map(user => `❖ @${ctx.getId(user.id)}`).join("\n");
        await ctx.reply({
            text: text.trim() || ctx.format.info(config.msg.notFound),
            mentions
        });
    }
}, {
    name: "listgroup",
    aliases: ["listgc"],
    category: "owner",
    permissions: {
        owner: true
    },
    code: async (ctx) => {
        const groups = Object.values(await ctx.core.groupFetchAllParticipating()).filter(group => !group.announce && !group.isCommunity && !group.isCommunityAnnounce);
        const text = groups.map(group =>
            `❖ ${ctx.format.bold("Nama")}: ${group.subject}\n` +
            `❖ ${ctx.format.bold("ID")}: ${group.id}`
        ).join("\n\n");
        await ctx.reply(text.trim() || ctx.format.info(config.msg.notFound));
    }
}, {
    name: "listpremiumuser",
    aliases: ["listprem", "listpremium"],
    category: "owner",
    permissions: {
        owner: true
    },
    code: async (ctx) => {
        const now = Date.now();
        const users = ctx.db.users.getMany(user => user.premium && (user.premiumExpiration == null || user.premiumExpiration > now));
        const mentions = users.map(user => user.id);
        const text = users.map(user =>
            `❖ @${ctx.getId(user.id)} (${ctx.helper.formatExpiration(ctx.format, user.premiumExpiration)})`
        ).join("\n");
        await ctx.reply({
            text: text.trim() || ctx.format.info(config.msg.notFound),
            mentions
        });
    }
}];