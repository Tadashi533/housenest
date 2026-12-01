export async function GET(request, { params }) {
    const { name } = await params;
    if (!/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.(?:jpe?g|png|webp)$/i.test(name))
        return new Response(null, { status: 404 });
    try {
        const image = await fetch(`${getBackendUrl()}/uploads/${name}`, { cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(15000) });
        const mime = image.headers.get("content-type") || "";
        if (!image.ok || !["image/jpeg", "image/png", "image/webp"].includes(mime.split(";")[0].trim().toLowerCase()))
            return new Response(null, { status: 404 });
        return new Response(image.body, { headers: { "Content-Type": mime, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" } });
    }
    catch {
        return new Response(null, { status: 404 });
    }
}
import { getBackendUrl } from "@/lib/environment.mjs";
