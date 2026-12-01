import { proxyBackend } from "@/lib/backend";
export const dynamic = "force-dynamic";
async function handler(request, { params }) {
    const { path } = await params;
    if (!Array.isArray(path) || path.length > 5 || !path.every((part) => /^[A-Za-z0-9_-]+$/.test(part))) {
        return Response.json({ error: "Invalid request." }, { status: 400 });
    }
    return proxyBackend(request, `/api/v1/admin/${path.join("/")}`);
}
export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
