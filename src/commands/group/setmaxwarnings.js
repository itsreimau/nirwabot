import { usage } from "../../lib/helpers.js";

export default {
    name: "setmaxwarnings",
    aliases: ["setmaxwarn"],
    category: "group",
    permissions: {
        admin: true,
        botAdmin: true,
        group: true
    },
    run: async ({
        m,
        args,
        prefix,
        command,
        db
    }) => {
        const value = Number(args[0]);
        if (!Number.isInteger(value) || value < 1)
            return await usage(m, {
                prefix,
                command,
                example: "3"
            });

        const group = db.getGroup(m.chat);
        group.maxWarnings = value;
        db.save();
        await m.reply(`Max warnings diubah ke ${value}.`);
    }
};