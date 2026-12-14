module.exports = {
    name: "setmaxwarnings",
    aliases: ["setmaxwarn"],
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    code: async (ctx) => {
        const input = Number(ctx.args[0]);
        if (!Number.isInteger(input) || input < 1)
            return await ctx.usage({
                example: "8"
            });

        const groupDb = ctx.db.group;
        groupDb.maxwarnings = input;
        groupDb.save();
        await ctx.reply(ctx.format.info("Max warnings diubah."));
    }
};