import { Database } from "@itsliaaa/starforge";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

function createDefaultRoot() {
    return {
        settings: {
            mode: "public",
            autoRead: true,
            lastPrefix: ".",
            blacklistBroadcast: [],
            text: {},
            restart: null
        },
        users: {},
        groups: {}
    };
}

function normalizeRoot(raw) {
    const defaults = createDefaultRoot();
    const root = raw && typeof raw === "object" ? raw : {};

    return {
        settings: {
            ...defaults.settings,
            ...(root.settings && typeof root.settings === "object" ? root.settings : {}),
            blacklistBroadcast: Array.isArray(root.settings?.blacklistBroadcast) ? root.settings.blacklistBroadcast : [],
            text: root.settings?.text && typeof root.settings.text === "object" ? root.settings.text : {}
        },
        users: root.users && typeof root.users === "object" ? root.users : {},
        groups: root.groups && typeof root.groups === "object" ? root.groups : {}
    };
}

export async function createDatabase(dbPath = "data/database.sqlite") {
    const resolvedPath = resolve(dbPath);
    mkdirSync(dirname(resolvedPath), {
        recursive: true
    });

    const adapter = Database.createSqliteDatabase(resolvedPath, {
        driver: "auto"
    });
    await adapter.open();

    let data = normalizeRoot(await adapter.read());
    let writeTimer = null;
    let writeQueue = Promise.resolve();
    let dirty = false;
    let closed = false;

    async function persistNow() {
        if (closed || !dirty) return;
        dirty = false;
        const snapshot = structuredClone(data);
        writeQueue = writeQueue.then(() => adapter.write(snapshot)).catch(error => console.error("[db] Write failed:", error.message));
        await writeQueue;
    }

    function save() {
        if (closed) return;
        dirty = true;
        if (writeTimer) return;
        writeTimer = setTimeout(() => {
            writeTimer = null;
            void persistNow();
        }, 250);
        writeTimer.unref?.();
    }

    async function flush() {
        if (writeTimer) {
            clearTimeout(writeTimer);
            writeTimer = null;
        }
        await persistNow();
        await writeQueue;
    }

    async function close() {
        if (closed) return;
        await flush();
        closed = true;
        await adapter.close();
    }

    function getUser(jid, name) {
        if (!jid) return null;
        if (!data.users[jid]) {
            data.users[jid] = {
                name: name || "Unknown",
                premium: false,
                premiumExp: null,
                banned: false,
                autodl: false,
                aiSession: {},
                lastSentMsg: {}
            };
            save();
        }

        const user = data.users[jid];
        let changed = false;

        if (name && user.name !== name) {
            user.name = name;
            changed = true;
        }

        if (user.premium && user.premiumExp != null && Date.now() >= user.premiumExp) {
            user.premium = false;
            user.premiumExp = null;
            changed = true;
        }

        if (changed) save();
        return user;
    }

    function resetUser(jid) {
        if (!jid || !data.users[jid]) return false;
        delete data.users[jid];
        save();
        return true;
    }

    function getGroup(jid) {
        if (!jid) return null;
        if (!data.groups[jid]) {
            data.groups[jid] = {
                mutebot: false,
                mute: [],
                warnings: [],
                maxWarnings: 3,
                options: {},
                text: {},
                members: [],
                lastTopResetMonth: null
            };
            save();
        }
        return data.groups[jid];
    }

    return {
        get settings() {
            return data.settings;
        },
        get users() {
            return data.users;
        },
        get groups() {
            return data.groups;
        },
        getUser,
        resetUser,
        getGroup,
        save,
        flush,
        close
    };
}