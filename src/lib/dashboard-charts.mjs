export const enquiryTypes = [
    { key: "contact", label: "Contact", color: "#38bdf8" },
    { key: "viewing", label: "Viewings", color: "#168467" },
    { key: "valuation", label: "Valuations", color: "#a78bfa" },
    { key: "purchase", label: "Purchases", color: "#fbbf24" },
    { key: "rental", label: "Rentals", color: "#fb7185" },
];

export function chartCount(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : 0;
}

export function trafficRows(rows = [], days = 30, trackingSince) {
    return (Array.isArray(rows) ? rows : [])
        .filter((row) => row && /^\d{4}-\d{2}-\d{2}$/.test(row.date))
        .map((row) => ({ date: row.date, visitors: chartCount(row.visitors), views: chartCount(row.views) }))
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-days)
        .filter((row) => !trackingSince || row.date >= trackingSince);
}

export function enquiryRows(rows = []) {
    return (Array.isArray(rows) ? rows : [])
        .filter((row) => row && /^\d{4}-\d{2}$/.test(row.month))
        .map((row) => {
            const values = Object.fromEntries(enquiryTypes.map(({ key }) => [key, chartCount(row[key])]));
            return { month: row.month, ...values, total: Object.values(values).reduce((sum, value) => sum + value, 0) };
        })
        .sort((a, b) => a.month.localeCompare(b.month));
}

export function chartAxis(values) {
    const maximum = Math.max(0, ...values.map(chartCount));
    const target = Math.max(1, maximum / 4);
    const magnitude = 10 ** Math.floor(Math.log10(target));
    const step = [1, 2, 5, 10].find((value) => value * magnitude >= target) * magnitude;
    const limit = Math.max(4, Math.ceil(maximum / step) * step);
    return { maximum: limit, ticks: Array.from({ length: limit / step + 1 }, (_, index) => index * step) };
}

export function tickIndices(length, width) {
    if (!length) return [];
    const labels = Math.min(length, width < 400 ? 2 : width < 640 ? 4 : 6);
    return [...new Set(Array.from({ length: labels }, (_, index) => Math.round(index * (length - 1) / Math.max(1, labels - 1))))];
}

export function plotX(index, length, left, right) {
    return length <= 1 ? (left + right) / 2 : left + index * (right - left) / (length - 1);
}

export function percentage(value, total) {
    return total > 0 ? Math.min(100, Math.max(0, chartCount(value) / total * 100)) : 0;
}
