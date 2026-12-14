const usage = {
    example: "@6281234567891",
    notes: ["Balas/quote pesan target."]
};

function createRoleCommand({
    name,
    method,
    ownerMsg,
    replyMsg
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
            const target = await ctx.target(["quoted", "mentioned"]);
            if (!target.id) return await ctx.usage(usage);
            if (await ctx.group().isOwner(target.id)) return await ctx.reply(ctx.format.info(ownerMsg));
            await ctx.group()[method](target.id);
            await ctx.reply(ctx.format.info(replyMsg));
        }
    };
}

module.exports = [createRoleCommand({
    name: "promote",
    method: "promote",
    ownerMsg: "Dia owner grup.",
    replyMsg: "Jadi admin."
}), createRoleCommand({
    name: "demote",
    method: "demote",
    ownerMsg: "Dia owner grup.",
    replyMsg: "Jadi anggota."
})];