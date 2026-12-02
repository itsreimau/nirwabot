const { WelcomeHandler } = require("../../events/welcome");

module.exports = {
    name: "simulate",
    aliases: ["sim"],
    category: "group",
    permissions: {
        botAdmin: true,
        group: true
    },
    code: async (ctx) => {
        const input = await ctx.requireText("join", {
            allowQuoted: false,
            notes: [`Gunakan: ${ctx.format.inlineCode("leave")} untuk simulasi keluar`]
        });
        if (!input) return;

        const welcome = {
            id: ctx.id,
            participant: {
                id: ctx.sender.jid,
                phoneNumber: ctx.sender.phoneNumber
            }
        };
        const actionMap = {
            j: "UserJoin",
            join: "UserJoin",
            l: "UserLeave",
            leave: "UserLeave"
        };
        const action = actionMap[input.toLowerCase()];
        if (!action) return await ctx.reply(ctx.format.info(`Simulasi ${ctx.format.inlineCode(input)} tidak valid.`));
        await WelcomeHandler(ctx, welcome, action, true);
        await ctx.reply(ctx.format.info("Simulasi berhasil."));
    }
};