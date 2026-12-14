const fs = require("node:fs");
const path = require("node:path");
const SimplDB = require("simpl.db");

const configPath = path.resolve(__dirname, "../config.json");
const db = new SimplDB({
    dataFile: configPath,
    tabSize: 2
});

const REQUIRED = {
    bot: ["name"],
    owner: ["name", "id"],
    system: ["timeZone"]
};

function getNested(obj, pathStr) {
    let cur = obj;
    for (const key of pathStr.split("_")) {
        if (cur && typeof cur === "object" && key in cur) cur = cur[key];
        else return null;
    }
    return cur;
}

function resolveTemplates(obj, root = obj) {
    for (const key of Object.keys(obj)) {
        const val = obj[key];
        if (typeof val === "string") {
            let out = val;
            let changed;
            let depth = 0;
            do {
                changed = false;
                out = out.replace(/%([^%]+)%/g, (m, p) => {
                    const resolved = getNested(root, p);
                    if (resolved === null) return m;
                    changed = true;
                    return String(resolved);
                });
            } while (changed && ++depth < 10);
            obj[key] = out;
        } else if (val && typeof val === "object") {
            resolveTemplates(val, root);
        }
    }
}

const config = {
    set(key, value) {
        const res = db.set(key, value);
        load();
        return res;
    }
};

function load() {
    if (!fs.existsSync(configPath)) throw new Error("config.json not found. Run 'npm run setup' or copy config.example.json to config.json.");
    const data = db.toJSON();
    resolveTemplates(data);
    Object.assign(config, data);
}

function validate(cfg) {
    const errors = [];
    for (const [section, keys] of Object.entries(REQUIRED)) {
        if (!cfg[section] || typeof cfg[section] !== "object") {
            errors.push(`Missing or invalid "${section}" section`);
            continue;
        }
        for (const key of keys) {
            const val = cfg[section][key];
            if (val === undefined || val === null || val === "") errors.push(`Missing "${section}.${key}"`);
        }
    }
    if (cfg.owner && !Array.isArray(cfg.owner.id)) errors.push(`"owner.id" must be an array`);
    if (cfg.owner?.co && !Array.isArray(cfg.owner.co)) errors.push(`"owner.co" must be an array`);
    if (errors.length)
        throw new Error(
            "Invalid config.json:\n" +
            `- ${errors.join("\n- ")}`
        );

    cfg.owner.co ||= [];
    cfg.owner.id ||= [];
    cfg.system ||= {};
    cfg.bot ||= {};
    cfg.msg ||= {};
    cfg.sticker ||= {};
}

load();
validate(config);

module.exports = config;