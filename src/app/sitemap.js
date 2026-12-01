import { readBackend } from "@/lib/backend";
import { getSiteUrl } from "@/lib/environment.mjs";
export const dynamic = "force-dynamic";
export default async function sitemap() {
    const base = getSiteUrl();
    const response = await readBackend("/api/v1/properties");
    const properties = Array.isArray(response?.items) ? response.items : [];
    return ["", "/properties", "/about", "/sell", "/contact", "/buying-guide", ...properties.map((p) => `/properties/${p.id}`)].map((path) => ({ url: `${base}${path}`, changeFrequency: "weekly", priority: path === "" ? 1 : path.startsWith("/properties/") ? 0.8 : 0.6 }));
}
