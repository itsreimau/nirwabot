const config = require("../../runtime/config");

module.exports = {
    name: "label",
    aliases: ["tag"],
    category: "owner",
    permissions: {
        owner: true
    },
    code: async (ctx) => {
        const input = await ctx.requireText("bot wangsaf", {
            allowQuoted: false
        });
        if (!input) return;
        if (input.length > 30) return await ctx.reply(ctx.format.info("Maks 30 karakter."));

        const waitMsg = await ctx.reply(ctx.format.info(config.msg.wait));
        const groupJids = Object.values(await ctx.core.groupFetchAllParticipating()).filter(g => !g.announce && !g.isCommunity && !g.isCommunityAnnounce).map(g => g.id);
        const {
            delays
        } = ctx.helper.calculateDelays(groupJids.length);
        let updatedCount = 0;
        for (let i = 0; i < groupJids.length; i++) {
            if (ctx.bot.isShuttingDown) break;
            try {
                await ctx.core.updateMemberLabel(groupJids[i], input);
                updatedCount++;
                await ctx.edit(ctx.format.info(`Label diubah ke ${ctx.format.inlineCode(input)} di ${updatedCount}/${groupJids.length} grup.`), waitMsg.key);
                await ctx.helper.delay(delays[i]);
            } catch {}
        }
        await ctx.edit(ctx.format.info(`Label diubah ke ${ctx.format.inlineCode(input)} di ${updatedCount}/${groupJids.length} grup.`), waitMsg.key);
    }
};