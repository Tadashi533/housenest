import { proxyBackend } from "@/lib/backend";

export async function POST(request) {
    return proxyBackend(request, "/api/v1/visits");
}
