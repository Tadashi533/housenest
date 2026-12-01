import { getBackendUrl } from "./environment.mjs";
export async function readBackend(path) {
    try {
        const response = await fetch(`${getBackendUrl()}${path}`, { cache: "no-store", signal: AbortSignal.timeout(15000) });
        if (!response.ok)
            return null;
        return await response.json();
    }
    catch {
        return null;
    }
}
export async function proxyBackend(request, path) {
    const method = request.method;
    const isMutation = !["GET", "HEAD"].includes(method);
    if (isMutation) {
        const origin = request.headers.get("origin");
        if (request.headers.get("sec-fetch-site") === "cross-site") {
            return Response.json({ error: "This request isn't allowed." }, { status: 403 });
        }
        if (origin) {
            try {
                if (new URL(origin).origin !== new URL(request.url).origin) throw new Error("Invalid origin");
            } catch {
                return Response.json({ error: "This request isn't allowed." }, { status: 403 });
            }
        }
    }
    try {
        const headers = new Headers();
        for (const name of ["content-type", "cookie", "accept", "user-agent"]) {
            const value = request.headers.get(name);
            if (value)
                headers.set(name, value);
        }
        const body = isMutation ? await request.arrayBuffer() : undefined;
        const response = await fetch(`${getBackendUrl()}${path}`, { method, headers, body, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(15000) });
        const contentType = response.headers.get("content-type") || "application/json";
        const outgoing = new Headers({ "Content-Type": contentType, "Cache-Control": "no-store" });
        for (const name of ["retry-after", "allow", "www-authenticate"]) {
            const value = response.headers.get(name);
            if (value) outgoing.set(name, value);
        }
        const cookies = response.headers.getSetCookie?.() || [];
        cookies.forEach((cookie) => outgoing.append("Set-Cookie", cookie));
        if (!cookies.length && response.headers.get("set-cookie"))
            outgoing.append("Set-Cookie", response.headers.get("set-cookie"));
        return new Response(response.body, { status: response.status, headers: outgoing });
    }
    catch {
        return Response.json({ error: "Website services are temporarily unavailable." }, { status: 503 });
    }
}
