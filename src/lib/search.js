import { amenityOptions, money } from "@/lib/properties";
const readNumber = (value) => value && Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : undefined;
export function readFilters(params, cities = [], kinds = []) {
    const city = params.get("city");
    return {
        type: params.get("type") === "sale" ? "sale" : params.get("type") === "rent" ? "rent" : undefined,
        q: params.get("q")?.trim() || undefined,
        city: city && cities.includes(city) ? city : undefined,
        kind: kinds.includes(params.get("kind")) ? params.get("kind") : undefined,
        beds: readNumber(params.get("beds")),
        baths: readNumber(params.get("baths")),
        min: readNumber(params.get("min")),
        max: readNumber(params.get("max")),
        amenities: amenityOptions.filter((option) => params.getAll("amenity").includes(option.id)).map((option) => option.id),
        sort: ["new", "low", "high", "area"].find((value) => value === params.get("sort")),
    };
}
export function filterParams(filters) {
    const params = new URLSearchParams();
    for (const key of ["type", "q", "city", "kind", "beds", "baths", "min", "max", "sort"]) {
        const value = filters[key];
        if (value !== undefined && value !== "")
            params.set(key, String(value));
    }
    amenityOptions.forEach((option) => {
        if (filters.amenities?.includes(option.id))
            params.append("amenity", option.id);
    });
    return params;
}
export function propertySearchUrl(filters) {
    const params = filterParams(filters);
    return `/properties${params.size ? `?${params}` : ""}`;
}
export function filterLabels(filters) {
    const labels = [];
    if (filters.type)
        labels.push({ key: "type", label: filters.type === "sale" ? "For sale" : "For rent" });
    if (filters.q)
        labels.push({ key: "q", label: `“${filters.q}”` });
    if (filters.city)
        labels.push({ key: "city", label: filters.city });
    if (filters.kind)
        labels.push({ key: "kind", label: filters.kind });
    if (filters.beds)
        labels.push({ key: "beds", label: `${filters.beds}+ bedrooms` });
    if (filters.baths)
        labels.push({ key: "baths", label: `${filters.baths}+ bathrooms` });
    if (filters.min)
        labels.push({ key: "min", label: `From ${money(filters.min)}` });
    if (filters.max)
        labels.push({ key: "max", label: `Up to ${money(filters.max)}` });
    amenityOptions.forEach((option) => {
        if (filters.amenities?.includes(option.id))
            labels.push({ key: "amenities", label: option.label, value: option.id });
    });
    return labels;
}
