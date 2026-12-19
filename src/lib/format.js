import { Utilities } from "@itsliaaa/starforge";

export const bold = (text) => `*${text}*`;
export const italic = (text) => `_${text}_`;
export const inlineCode = (text) => `\`${text}\``;
export const monospace = (text) => `\`\`\`${text}\`\`\``;
export const quote = (text) => `> ${text}`;
export const strikethrough = (text) => `~${text}~`;

export function ucwords(text) {
    return text ? String(text).toLowerCase().replace(/\b\w/g, (t) => t.toUpperCase()) : "";
}

export function formatDuration(ms, requestedParts = null) {
    if (!ms || ms <= 0) return "0 detik";

    const totalSeconds = Math.floor(ms / 1000);
    const milliseconds = Math.floor(ms % 1000);

    const daysTotal = Math.floor(totalSeconds / 86400);
    const years = Math.floor(daysTotal / 365);
    const months = Math.floor((daysTotal % 365) / 30);
    const weeks = Math.floor(((daysTotal % 365) % 30) / 7);
    const days = ((daysTotal % 365) % 30) % 7;
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const units = {
        tahun: years,
        bulan: months,
        minggu: weeks,
        hari: days,
        jam: hours,
        menit: minutes,
        detik: seconds,
        milidetik: milliseconds
    };

    const parts = [];
    if (Array.isArray(requestedParts) && requestedParts.length) {
        for (const part of requestedParts) {
            if (part in units) parts.push(`${units[part]} ${part}`);
        }
    } else {
        const hasLarger = totalSeconds >= 1;
        for (const [unit, value] of Object.entries(units)) {
            if (unit === "milidetik") {
                if (!hasLarger && value > 0) parts.push(`${value} ${unit}`);
            } else if (value > 0) {
                parts.push(`${value} ${unit}`);
            }
        }
    }

    return parts.length ? parts.join(" ") : "0 detik";
}

export function formatSize(bytes, perSecond = false) {
    const suffix = perSecond ? "/s" : "";
    if (!bytes || bytes <= 0) return `0 B${suffix}`;
    return `${Utilities.formatSize(bytes)}${suffix}`;
}