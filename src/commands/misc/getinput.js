module.exports = {
    name: "getinput",
    aliases: ["input"],
    category: "misc",
    code: async (ctx) => {
        const input = await ctx.requireText("rei ayanami");
        if (!input) return;
        await ctx.reply(input);
    }
};