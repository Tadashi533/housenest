export const getProperty = (id, items = []) => items.find((p) => p.id === id);
export const money = (n) => new Intl.NumberFormat("en-MW", { style: "currency", currency: "MWK", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);
export const formatPrice = (p) => p.type === "rent" ? `${money(p.price)}/mo` : money(p.price);
export const amenityOptions = [
    { id: "garden", label: "Garden", terms: ["garden"] },
    { id: "parking", label: "Parking / garage", terms: ["parking", "garage", "driveway"] },
    { id: "pool", label: "Pool", terms: ["pool"] },
    { id: "furnished", label: "Furnished", terms: ["furnished"] },
    { id: "pets", label: "Pets allowed", terms: ["pets allowed"] },
    { id: "office", label: "Home office", terms: ["home office"] },
];
export function filterProperties(items, f) {
    const q = f.q?.toLowerCase().trim();
    const out = items.filter((p) => (!f.type || p.type === f.type) && (!f.kind || p.kind === f.kind) && (!f.city || p.city === f.city) && (!f.beds || p.beds >= f.beds) && (!f.baths || p.baths >= f.baths) && (!f.min || p.price >= f.min) && (!f.max || p.price <= f.max) && (!q || `${p.title} ${p.city} ${p.address} ${p.features.join(" ")}`.toLowerCase().includes(q)) && (!f.amenities?.length || f.amenities.every((id) => {
        const amenity = amenityOptions.find((option) => option.id === id);
        return !!amenity && p.features.some((feature) => amenity.terms.some((term) => feature.toLowerCase().includes(term)));
    })));
    if (f.sort === "low")
        out.sort((a, b) => a.price - b.price);
    if (f.sort === "high")
        out.sort((a, b) => b.price - a.price);
    if (f.sort === "new")
        out.sort((a, b) => b.year - a.year);
    if (f.sort === "area")
        out.sort((a, b) => b.area - a.area);
    return out;
}
export function monthlyMortgage(price, depositPct, ratePct, years) {
    const amount = price * (1 - depositPct / 100);
    const r = ratePct / 100 / 12;
    const n = years * 12;
    return n > 0 ? (r === 0 ? amount / n : amount * r / (1 - Math.pow(1 + r, -n))) : 0;
}
export function recommendedProperties(items, id, count = 3) {
    const current = getProperty(id, items);
    if (!current)
        return items.slice(0, count);
    return items.filter((p) => p.id !== id).map((p) => ({ p, score: (p.type === current.type ? 8 : 0) + (p.kind === current.kind ? 4 : 0) + (p.city === current.city ? 5 : 0) + Math.max(0, 5 - Math.abs(p.price - current.price) / Math.max(current.price, 1) * 10) })).sort((a, b) => b.score - a.score).slice(0, count).map(({ p }) => p);
}
