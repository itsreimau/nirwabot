function createPendingCommand({
    name,
    method,
    allNote,
    allReply,
    singleReply
}) {
    return {
        name,
        category: "group",
        permissions: {
            admin: true,
            botAdmin: true,
            group: true
        },
        code: async (ctx) => {
            if (ctx.args[0]?.toLowerCase() === "all") {
                const pendings = await ctx.group().pendingMembers();
                if (!pendings.length) return await ctx.reply(ctx.format.info("Tidak ada pending."));
                const allJids = pendings.map(pending => pending.lid);
                await ctx.group()[method](allJids);
                return await ctx.reply(ctx.format.info(`${allReply} (${allJids.length}).`));
            }

            const target = await ctx.target(["text"]);
            if (!target.id)
                return await ctx.usage({
                    example: "6281234567891",
                    notes: [`Ketik: ${ctx.format.inlineCode(`${ctx.used.prefix + ctx.used.command} all`)} ${allNote}`]
                });
            const pendings = await ctx.group().pendingMembers();
            if (!pendings.some(pending => ctx.helper.areJidsSameUser(pending.lid, target.id))) return await ctx.reply(ctx.format.info("Tidak ada di daftar pending."));

            await ctx.group()[method](target.id);
            await ctx.reply(ctx.format.info(singleReply));
        }
    };
}

module.exports = [createPendingCommand({
    name: "approve",
    method: "approvePendingMembers",
    allNote: "untuk menyetujui semua",
    allReply: "Disetujui semua",
    singleReply: "Disetujui."
}), createPendingCommand({
    name: "reject",
    method: "rejectPendingMembers",
    allNote: "untuk menolak semua",
    allReply: "Ditolak semua",
    singleReply: "Ditolak."
})];