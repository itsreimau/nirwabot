const Baileys = require("baileys");

function createGroupsHelper(ctx) {
    return {
        create: (subject, members) => ctx._client.groupCreate(subject, members),
        inviteCodeInfo: (code) => ctx._client.groupGetInviteInfo(code),
        acceptInvite: (code) => ctx._client.groupAcceptInvite(code),
        acceptInviteV4: (key, inviteMessage) => ctx._client.groupAcceptInviteV4(key, inviteMessage)
    };
}

function createGroupHelper(ctx, jid) {
    const cacheKey = `groupMeta:${jid}`;
    const metadata = () => {
        if (!ctx._state[cacheKey]) ctx._state[cacheKey] = ctx._client.groupMetadata(jid).catch(() => ({}));
        return ctx._state[cacheKey];
    };
    const invalidate = () => delete ctx._state[cacheKey];
    const getField = async (key) => (await metadata())?.[key] || null;
    const isMemberCheck = async (targetJid, checkFn) => {
        if (!targetJid) return false;
        const members = await getField("participants");
        if (!members) return false;
        return members.some(m => [m.id, m.lid, m.phoneNumber].some(id => id && Baileys.areJidsSameUser(id, targetJid)) && checkFn(m));
    };
    const membersUpdate = async (members, action) => {
        const res = await ctx._client.groupParticipantsUpdate(jid, Array.isArray(members) ? members : [members], action);
        invalidate();
        return res;
    };
    const pendingUpdate = (members, action) => ctx._client.groupRequestParticipantsUpdate(jid, Array.isArray(members) ? members : [members], action);
    const updateSetting = async (setting) => {
        const res = await ctx._client.groupSettingUpdate(jid, setting);
        invalidate();
        return res;
    };

    return {
        jid,
        id: jid,
        metadata,
        name: () => getField("subject"),
        description: () => getField("desc"),
        owner: () => getField("owner"),
        members: () => getField("participants"),
        updateSubject: async (subject) => {
            const res = await ctx._client.groupUpdateSubject(jid, subject);
            invalidate();
            return res;
        },
        updateDescription: async (description) => {
            const res = await ctx._client.groupUpdateDescription(jid, description);
            invalidate();
            return res;
        },
        updateProfilePicture: (buffer, dimensions) => ctx._client.updateProfilePicture(jid, buffer, dimensions),
        updateSetting,
        open: () => updateSetting("not_announcement"),
        close: () => updateSetting("announcement"),
        lock: () => updateSetting("locked"),
        unlock: () => updateSetting("unlocked"),
        kick: (members) => membersUpdate(members, "remove"),
        add: (members) => membersUpdate(members, "add"),
        promote: (members) => membersUpdate(members, "promote"),
        demote: (members) => membersUpdate(members, "demote"),
        leave: () => ctx._client.groupLeave(jid),
        inviteCode: () => ctx._client.groupInviteCode(jid),
        revokeInviteCode: () => ctx._client.groupRevokeInvite(jid),
        pendingMembers: () => ctx._client.groupRequestParticipantsList(jid),
        approvePendingMembers: (members) => pendingUpdate(members, "approve"),
        rejectPendingMembers: (members) => pendingUpdate(members, "reject"),
        toggleEphemeral: (expiration) => ctx._client.groupToggleEphemeral(jid, expiration),
        membersCanAddMemberMode: (mode) => ctx._client.groupMemberAddMode(jid, mode === "on" ? "all_member_add" : "admin_add"),
        joinApproval: (mode) => ctx._client.groupJoinApprovalMode(jid, mode),
        isMemberExist: (targetJid) => isMemberCheck(targetJid, () => true),
        isAdmin: (targetJid) => isMemberCheck(targetJid, m => !!m.admin),
        isOwner: (targetJid) => isMemberCheck(targetJid, m => m.admin === "superadmin"),
        isSenderAdmin: () => isMemberCheck(ctx._sender.jid, m => !!m.admin),
        isSenderOwner: () => isMemberCheck(ctx._sender.jid, m => m.admin === "superadmin"),
        isBotAdmin: () => isMemberCheck(ctx.me?.id, m => !!m.admin)
    };
}

module.exports = {
    createGroupHelper,
    createGroupsHelper
};