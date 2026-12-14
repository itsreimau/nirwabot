const { MB } = require("baileys");
const config = require("../../config");

module.exports = {
    name: "chatgpt",
    aliases: ["ai", "gpt"],
    category: "ai",
    code: async (ctx) => {
        const input = await ctx.requireText("apa itu evangelion?", {
            notes: [
                `Ketik: ${ctx.format.inlineCode(`${ctx.used.prefix + ctx.used.command} reset`)} untuk reset riwayat`
            ]
        });
        if (!input) return;
        const senderDb = ctx.db.user;
        senderDb.sessionId ||= {};
        if (input.toLowerCase() === "reset") {
            senderDb.sessionId.chatgpt = [];
            senderDb.save();
            return await ctx.reply(ctx.format.info("Riwayat direset."));
        }

        try {
            const existingSession = Array.isArray(senderDb.sessionId?.chatgpt) ? senderDb.sessionId.chatgpt : [];
            const apiUrl = ctx.api.createUrl("omegatech", "/api/ai/chatgpt-v2", {
                action: "chat",
                message: input,
                chatId: existingSession[0] || "",
                sessionId: existingSession[1] || ""
            });
            const result = (await ctx.request.get(apiUrl)).data?.data;
            if (!result?.reply) return await ctx.reply(ctx.format.info(config.msg.notFound));
            if (!existingSession.length && result.chatId && result.sessionId) {
                senderDb.sessionId.chatgpt = [result.chatId, result.sessionId];
                senderDb.save();
            }
            await new MB.AIRich(ctx.core).addText(result.reply).send(ctx.id, {
                quoted: ctx.msg
            });
        } catch (error) {
            senderDb.sessionId.chatgpt = [];
            senderDb.save();
            await ctx.helper.reportError(ctx, error, true);
        }
    }
};