const config = require("../../config");

module.exports = [{
    name: "listmute",
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    code: async (ctx) => {
        const now = Date.now();
        const muteList = (ctx.db.group.mute || []).filter(mute => mute.expiration == null || mute.expiration > now);
        const mentions = muteList.map(mute => mute.id);
        const text = muteList.map(mute =>
            `❖ @${ctx.getId(mute.id)} (${ctx.helper.formatExpiration(ctx.format, mute.expiration)})`
        ).join("\n");
        await ctx.reply({
            text: text.trim() || ctx.format.info(config.msg.notFound),
            mentions
        });
    }
}, {
    name: "listpendingmembers",
    aliases: ["pendingmembers"],
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    code: async (ctx) => {
        const pendings = await ctx.group().pendingMembers();
        const text = pendings.map(pending => `❖ ${ctx.getId(pending.lid)}`).join("\n");
        await ctx.reply(text.trim() || ctx.format.info(config.msg.notFound));
    }
}, {
    name: "listwarning",
    aliases: ["listwarn"],
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    code: async (ctx) => {
        const warnings = ctx.db.group.warnings;
        const mentions = warnings.map(warning => warning.id);
        const text = warnings.map(warning => `❖ @${ctx.getId(warning.id)} (${warning.count}/${ctx.db.group.maxwarnings})`).join("\n");
        await ctx.reply({
            text: text.trim() || ctx.format.info(config.msg.notFound),
            mentions
        });
    }
}];