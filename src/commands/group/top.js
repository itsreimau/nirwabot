const config = require("../../../runtime/config");

class TopHandler {
    constructor(option) {
        this.name = option.name;
        this.aliases = option.aliases;
        this.sortDirection = option.sortDirection;
    }

    async handle(ctx) {
        if (ctx.bot.flushActivity) ctx.bot.flushActivity();
        const currentMembers = await ctx.group().members();
        const currentMemberIds = (currentMembers || []).map(m => m.id);
        const groupDb = ctx.db.group;
        let members = groupDb.members || [];
        let dirty = false;
        const {
            yearMonth: currentMonth
        } = ctx.helper.getTimeInfo();
        if (groupDb.lastTopResetMonth && groupDb.lastTopResetMonth !== currentMonth) {
            members = members.map(member => ({
                ...member,
                sent: 0
            }));
            groupDb.lastTopResetMonth = currentMonth;
            dirty = true;
        } else if (!groupDb.lastTopResetMonth) {
            groupDb.lastTopResetMonth = currentMonth;
            dirty = true;
        }
        const filtered = members.filter(member => currentMemberIds.some(id => ctx.helper.areJidsSameUser(id, member.id)));
        if (filtered.length !== members.length) {
            members = filtered;
            dirty = true;
        }
        if (dirty) {
            groupDb.members = members;
            groupDb.save();
        }
        const ranked = members.filter(member => !ctx.helper.areJidsSameUser(member.id, ctx.me.lid)).sort((a, b) => this.sortDirection === "asc" ? a.sent - b.sent : b.sent - a.sent).slice(0, 10);
        const mentions = [];
        const text = ranked.map((member, idx) => {
            const isSelf = ctx.helper.areJidsSameUser(member.id, ctx.sender.jid);
            let displayName = member.pushName || ctx.getId(member.id);
            if (isSelf) {
                displayName = `@${ctx.getId(member.id)}`;
                mentions.push(member.id);
            }
            const prefix = idx < 3 ? "❖" : `❖ ${idx + 1}.`;
            return `${prefix} ${displayName} - ${member.sent} pesan`;
        }).join("\n");
        await ctx.reply({
            text: text.trim() || ctx.format.info(config.msg.notFound),
            mentions
        });
    }
}

const options = {
    topsider: {
        name: "topsider",
        aliases: ["sider"],
        sortDirection: "asc"
    },
    topyapping: {
        name: "topyapping",
        aliases: ["yapping"],
        sortDirection: "desc"
    }
};

module.exports = Object.entries(options).map(([, option]) => {
    const handler = new TopHandler(option);
    return {
        name: handler.name,
        aliases: handler.aliases,
        category: "group",
        permissions: {
            group: true
        },
        code: async (ctx) => await handler.handle(ctx)
    };
});