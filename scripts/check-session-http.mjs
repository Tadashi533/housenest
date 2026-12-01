import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

const base = new URL(process.argv[2] || "http://localhost:3000");
assert.ok(process.env.HOUSENEST_ADMIN_EMAIL && process.env.HOUSENEST_ADMIN_PASSWORD, "Set HOUSENEST_ADMIN_EMAIL and HOUSENEST_ADMIN_PASSWORD");
const jar = new Map();
async function request(path, options = {}, expected = 200) {
    const response = await fetch(new URL(`/api/admin/${path}`, base), {
        ...options, headers: { Origin: base.origin, "Content-Type": "application/json", Cookie: [...jar].map(([key, value]) => `${key}=${value}`).join("; "), ...options.headers },
        signal: AbortSignal.timeout(15000),
    });
    const cookies = response.headers.getSetCookie();
    for (const cookie of cookies) {
        const pair = cookie.split(";")[0];
        const index = pair.indexOf("=");
        jar.set(pair.slice(0, index), pair.slice(index + 1));
    }
    const data = await response.json();
    assert.equal(response.status, expected, `${path}: expected HTTP ${expected}, received ${response.status}`);
    return { data, cookies };
}
async function login() {
    return request("login", { method: "POST", body: JSON.stringify({ email: process.env.HOUSENEST_ADMIN_EMAIL, password: process.env.HOUSENEST_ADMIN_PASSWORD }) });
}
function age(seconds) {
    const id = jar.get("housenest_session");
    assert.match(id || "", /^[a-f0-9]{32}$/);
    const result = spawnSync(process.env.HOUSENEST_PHP || "php", ["backend/scripts/check-sessions.php", "--age-session"], {
        input: JSON.stringify({ id, seconds }), encoding: "utf8", windowsHide: true,
    });
    assert.equal(result.status, 0, result.stderr || result.error?.message || "Could not adjust the private test session");
}
function sessionCookie(cookies) { return cookies.filter((cookie) => cookie.startsWith("housenest_session=")).at(-1) || ""; }

try {
    const first = await login();
    assert.equal(first.data.session.idleTimeout, 10800);
    const originalCookie = sessionCookie(first.cookies);
    assert.match(originalCookie, /Max-Age=10800/i);
    assert.match(originalCookie, /HttpOnly/i);
    assert.match(originalCookie, /SameSite=Lax/i);
    const originalId = jar.get("housenest_session");
    const originalExpiry = Date.parse(originalCookie.match(/expires=([^;]+)/i)[1]);
    await new Promise((resolve) => setTimeout(resolve, 1100));
    age(7201);
    const active = await request("me");
    assert.equal(active.data.user.id, first.data.user.id);
    assert.equal(active.data.session.idleTimeout, 10800);
    assert.ok(active.data.session.expiresAt >= Date.now() + 10798 * 1000);
    assert.equal(jar.get("housenest_session"), originalId);
    assert.ok(Date.parse(sessionCookie(active.cookies).match(/expires=([^;]+)/i)[1]) > originalExpiry);
    console.log("PASS active session survives the old two-hour limit; proxy renews the three-hour HttpOnly cookie");

    age(600);
    const parallel = await Promise.all(["overview", "properties", "agents", "settings"].map((section) => request(section)));
    assert.equal(parallel.length, 4);
    assert.equal(jar.get("housenest_session"), originalId);
    await request("activity", { method: "POST" });
    console.log("PASS concurrent dashboard requests and activity keepalive preserve authentication after the old rotation interval");

    await request("logout", { method: "POST" });
    await request("me", {}, 401);
    console.log("PASS explicit logout immediately invalidates authentication");

    await login();
    age(10800);
    const expired = await request("me", {}, 401);
    assert.equal(expired.data.code, "SESSION_EXPIRED");
    await request("overview", {}, 401);
    await request("activity", { method: "POST" }, 401);
    console.log("PASS simulated three-hour inactivity expires the server session and cannot be revived by a keepalive");
} finally {
    if (jar.get("housenest_session")) await request("logout", { method: "POST" });
}
