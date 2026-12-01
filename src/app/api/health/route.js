import { proxyBackend } from "@/lib/backend";

export const dynamic = "force-dynamic";

export async function GET(request) {
    return proxyBackend(request, "/api/v1/health");
}
