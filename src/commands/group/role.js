const usage = {
    example: "@6281234567891",
    notes: ["Balas/quote pesan target."]
};

module.exports = [{
    name: "promote",
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    code: async (ctx) => {
        const target = await ctx.target(["quoted", "mentioned"]);
        if (!target.id) return await ctx.usage(usage);
        if (await ctx.group().isOwner(target.id)) return await ctx.reply(ctx.format.info("Dia owner grup."));
        await ctx.group().promote(target.id);
        await ctx.reply(ctx.format.info("Jadi admin."));
    }
}, {
    name: "demote",
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    code: async (ctx) => {
        const target = await ctx.target(["quoted", "mentioned"]);
        if (!target.id) return await ctx.usage(usage);
        if (await ctx.group().isOwner(target.id)) return await ctx.reply(ctx.format.info("Dia anggota."));
        await ctx.group().demote(target.id);
        await ctx.reply(ctx.format.info("Jadi anggota."));
    }
}];