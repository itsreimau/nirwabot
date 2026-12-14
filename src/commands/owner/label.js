const config = require("../../config");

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

        const groupJids = (await ctx.helper.getBroadcastableGroups(ctx.core)).map(g => g.id);
        if (!groupJids.length) return await ctx.reply(ctx.format.info(config.msg.notFound));
        const waitMsg = await ctx.reply(ctx.format.info(config.msg.wait));
        const editProgress = async (text) => {
            if (waitMsg?.key) await ctx.edit(ctx.format.info(text), waitMsg.key);
        };
        const {
            delays
        } = ctx.helper.calculateDelays(groupJids.length);
        let updatedCount = 0;
        for (let i = 0; i < groupJids.length; i++) {
            if (ctx.bot.isShuttingDown) break;
            try {
                await ctx.core.updateMemberLabel(groupJids[i], input);
                updatedCount++;
                await editProgress(`Label diubah ke ${ctx.format.inlineCode(input)} di ${updatedCount}/${groupJids.length} grup.`);
                await ctx.helper.delay(delays[i]);
            } catch {}
        }
        await editProgress(`Label diubah ke ${ctx.format.inlineCode(input)} di ${updatedCount}/${groupJids.length} grup.`);
    }
};