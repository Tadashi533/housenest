import { getSiteUrl } from "@/lib/environment.mjs";

export default function robots() {
    return {
        rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/checkout", "/orders", "/cart", "/saved", "/compare"] },
        sitemap: `${getSiteUrl()}/sitemap.xml`,
    };
}
