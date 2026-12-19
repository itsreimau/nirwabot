import { bold, formatDuration, ucwords } from "../../lib/format.js";

export default {
    name: "about",
    aliases: ["bot", "infobot"],
    category: "info",
    run: async ({
        m,
        db,
        config
    }) => {
        await m.reply(
            [
                `${config.botName} oleh ${config.ownerName}`,
                "",
                `${bold("Mode")}: ${ucwords(db.settings.mode)}`,
                `${bold("Uptime")}: ${formatDuration(Date.now() - config.readyAt)}`,
                `${bold("Database")}: ${Object.keys(db.users).length} user, ${Object.keys(db.groups).length} grup`,
                `${bold("Engine")}: zapo-js + @itsliaaa/starforge`
            ].join("\n")
        );
    }
};