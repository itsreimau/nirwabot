import { getTarget, parseDaysDuration, parseFlag, usage } from "../../lib/helpers.js";

const usageOpts = {
    example: "@6281234567891 30 -s",
    notes: ["Balas/quote pesan target."],
    flags: {
        "-s": "Diam, tanpa notifikasi"
    }
};

function createPremiumCommand({
    name,
    aliases,
    isAdd
}) {
    return {
        name,
        aliases,
        category: "owner",
        permissions: {
            owner: true
        },
        run: async ({
            client,
            m,
            args,
            text,
            prefix,
            command,
            db,
            config
        }) => {
            const target = await getTarget(client, m, args);
            if (!target.id)
                return await usage(m, {
                    prefix,
                    command,
                    ...usageOpts
                });

            const rawDuration = args[target.source === "quoted" ? 0 : 1];
            const {
                valid,
                days
            } = parseDaysDuration(rawDuration);
            if (isAdd && !valid) return await m.reply("Durasi premium harus > 0 hari.");

            const flag = parseFlag(text, {
                silent: {
                    type: "boolean",
                    short: "s",
                    default: false
                }
            });

            const targetUser = db.getUser(target.id);
            targetUser.premium = isAdd;
            targetUser.premiumExp = isAdd && days ? Date.now() + days * 24 * 60 * 60 * 1000 : null;
            db.save();

            const userMsg = !isAdd ? "Premium Anda dicabut oleh owner." : days ? `Anda mendapat premium ${days} hari dari owner.` : "Anda mendapat premium permanen dari owner.";

            const replyMsg = !isAdd ? "Premium dicabut." : days ? `Premium ${days} hari ditambahkan.` : "Premium permanen ditambahkan.";

            if (!flag.silent && !config.restrict) await client.sendText(target.id, userMsg).catch(() => {});

            await m.reply(replyMsg);
        }
    };
}

export default [createPremiumCommand({
    name: "addpremiumuser",
    aliases: ["addpremuser", "addprem", "apu"],
    isAdd: true
}), createPremiumCommand({
    name: "delpremiumuser",
    aliases: ["delpremuser", "delprem", "dpu"],
    isAdd: false
})];