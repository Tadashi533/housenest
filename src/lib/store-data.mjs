const collections = ["saved", "cart", "compare", "recent"];

export function emptyStore() {
    return { saved: [], cart: [], compare: [], recent: [], offers: [] };
}

// Browser storage can be edited, left behind by old versions, or corrupted.
export function normalizeStoredData(value) {
    const source = value && typeof value === "object" ? value : {};
    const result = emptyStore();
    for (const collection of collections) {
        result[collection] = Array.isArray(source[collection])
            ? [...new Set(source[collection].filter((id) => typeof id === "string" && id.length > 0 && id.length <= 180))]
            : [];
    }
    result.compare = result.compare.slice(0, 3);
    result.recent = result.recent.slice(0, 6);
    if (Array.isArray(source.offers)) {
        const references = new Set();
        result.offers = source.offers.filter((offer) => {
            if (!offer || !/^HN-[A-F0-9]{10}$/.test(offer.reference) || typeof offer.propertyId !== "string" || references.has(offer.reference)) return false;
            const amount = offer.kind === "rental" ? offer.monthlyRent : offer.offerAmount;
            if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0 || !Number.isFinite(Date.parse(offer.createdAt))) return false;
            references.add(offer.reference);
            return true;
        }).slice(0, 30).map((offer) => ({
            reference: offer.reference,
            propertyId: offer.propertyId,
            kind: offer.kind === "rental" ? "rental" : "purchase",
            createdAt: offer.createdAt,
            ...Object.fromEntries(["propertyTitle", "propertyAddress", "agentEmail", "funding", "preferredDate", "status"].filter((key) => typeof offer[key] === "string").map((key) => [key, offer[key]])),
            ...Object.fromEntries(["monthlyRent", "offerAmount", "tenancyMonths", "occupants"].filter((key) => typeof offer[key] === "number" && Number.isFinite(offer[key])).map((key) => [key, offer[key]])),
        }));
    }
    return result;
}
