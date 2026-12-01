import { proxyBackend } from "@/lib/backend";
export const dynamic = "force-dynamic";
export async function POST(request) { return proxyBackend(request, "/api/v1/enquiries"); }
