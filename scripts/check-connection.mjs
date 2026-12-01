import assert from "node:assert/strict";

const base = new URL(process.argv[2] || "http://localhost:3000");
let cookie = "";

async function request(path, options = {}, expectedStatus = 200) {
    const response = await fetch(new URL(path, base), {
        ...options,
        headers: { Origin: base.origin, ...(cookie ? { Cookie: cookie } : {}), ...options.headers },
        signal: AbortSignal.timeout(15000),
    });
    assert.equal(response.status, expectedStatus, `${path}: expected HTTP ${expectedStatus}, received ${response.status}`);
    const data = await response.json();
    return { response, data };
}

try {
    const { data: health } = await request("/api/health");
    assert.equal(health.ok, true, "Backend database health check failed");
    console.log("PASS frontend -> backend -> MySQL health");

    const { data: catalog } = await request("/api/properties");
    assert.ok(Array.isArray(catalog.items), "Missing property catalog");
    for (const property of catalog.items) {
        assert.equal(typeof property.id, "string");
        assert.equal(typeof property.price, "number");
        assert.ok(Array.isArray(property.images));
        assert.ok(Array.isArray(property.features));
    }
    console.log(`PASS property catalog (${catalog.items.length} listings)`);

    const { data: config } = await request("/api/settings");
    assert.ok(config.settings && typeof config.settings === "object", "Missing website settings");
    console.log("PASS website settings");

    await request("/api/admin/me", {}, 401);
    await request("/api/admin/overview", {}, 401);
    await request("/api/enquiries", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
    }, 400);
    await request("/api/enquiries", {
        method: "POST", headers: { Origin: "https://example.invalid", "Content-Type": "application/json" }, body: "{}",
    }, 403);
    console.log("PASS admin access protection, enquiry validation, and origin checks");

    if (process.env.HOUSENEST_ADMIN_EMAIL && process.env.HOUSENEST_ADMIN_PASSWORD) {
        try {
            const { response } = await request("/api/admin/login", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: process.env.HOUSENEST_ADMIN_EMAIL, password: process.env.HOUSENEST_ADMIN_PASSWORD }),
            });
            cookie = response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
            assert.ok(cookie.includes("housenest_session="), "Login did not set the admin session cookie");
            await request("/api/admin/me");
            for (const section of ["overview", "properties", "agents", "enquiries", "settings"]) {
                await request(`/api/admin/${section}`);
            }
            console.log("PASS admin login, session forwarding, and all dashboard endpoints");
        } finally {
            if (cookie) await request("/api/admin/logout", { method: "POST" });
        }
        await request("/api/admin/me", {}, 401);
        console.log("PASS logout invalidates the session");
    } else {
        console.log("SKIP authenticated checks: set HOUSENEST_ADMIN_EMAIL and HOUSENEST_ADMIN_PASSWORD to enable");
    }
} catch (error) {
    console.error(`FAIL ${error.message}`);
    if (error.cause) console.error(error.cause.message);
    process.exitCode = 1;
}
