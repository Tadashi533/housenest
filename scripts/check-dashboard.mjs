import assert from "node:assert/strict";

const base = process.argv[2] || "http://localhost:3000";
const debug = process.argv[3] || "http://127.0.0.1:9224";
const tabs = await (await fetch(`${debug}/json/list`)).json();
const socket = new WebSocket(tabs.find(tab => tab.type === "page").webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let id = 0;
const pending = new Map();
socket.onmessage = ({ data }) => {
    const result = JSON.parse(data);
    const handler = pending.get(result.id);
    if (!handler) return;
    pending.delete(result.id);
    result.error ? handler.reject(new Error(result.error.message)) : handler.resolve(result.result);
};
function send(method, params = {}) {
    return new Promise((resolve, reject) => {
        const next = ++id;
        pending.set(next, { resolve, reject });
        socket.send(JSON.stringify({ id: next, method, params }));
    });
}
async function evaluate(expression) {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
}
async function waitFor(expression) {
    const deadline = Date.now() + 25000;
    while (Date.now() < deadline) {
        if (await evaluate(expression)) return;
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error(`Timed out: ${expression}`);
}

try {
    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", { source: `
        window.adminRequests = [];
        const originalFetch = window.fetch;
        window.fetch = async function(input, options) {
            if (String(input).startsWith('/api/admin/')) {
                window.adminRequests.push(String(input));
                if (!String(input).endsWith('/me')) await new Promise(resolve => setTimeout(resolve, 650));
            }
            return originalFetch.call(this, input, options);
        };
    ` });
    await send("Page.navigate", { url: new URL("/admin/login", base).href });
    await waitFor('document.readyState === "complete" && !!document.querySelector("form")');
    if (!(await evaluate('fetch("/api/admin/me").then(r => r.ok)'))) {
        assert.ok(process.env.HOUSENEST_ADMIN_EMAIL && process.env.HOUSENEST_ADMIN_PASSWORD, "Set admin test credentials or sign in using the test browser");
        const credentials = { email: process.env.HOUSENEST_ADMIN_EMAIL, password: process.env.HOUSENEST_ADMIN_PASSWORD };
        assert.equal(await evaluate(`fetch('/api/admin/login', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(${JSON.stringify(credentials)})}).then(r => r.status)`), 200);
    }
    await send("Page.navigate", { url: new URL("/admin", base).href });
    await waitFor('!!document.querySelector(".admin-sidebar") && !document.querySelector("[data-admin-skeleton]") && !!document.querySelector("main .admin-panel")');
    await evaluate('window.savedSidebar = document.querySelector(".admin-sidebar"); window.savedHeader = document.querySelector("header"); window.savedDocument = document.documentElement; true;');
    const sessionChecks = await evaluate('window.adminRequests.filter(path => path === "/api/admin/me").length');
    assert.equal(await evaluate('document.querySelector(".admin-sidebar").textContent.includes("Sign out")'), false);
    assert.equal(await evaluate('document.querySelector(".admin-sidebar").textContent.includes("View public website")'), false);
    for (const section of ["properties", "agents", "enquiries", "settings", "overview"]) {
        const href = section === "overview" ? "/admin" : `/admin/${section}`;
        await evaluate(`document.querySelector('.admin-sidebar nav a[href="${href}"]').click()`);
        await waitFor(`!!document.querySelector('[data-admin-skeleton="${section}"]')`);
        assert.equal(await evaluate('window.savedSidebar === document.querySelector(".admin-sidebar") && window.savedHeader === document.querySelector("header") && window.savedDocument === document.documentElement'), true);
        await waitFor(`location.pathname === '${href}' && !document.querySelector('[data-admin-skeleton]')`);
        assert.equal(await evaluate('document.querySelector(".admin-sidebar nav a[aria-current=page]").getAttribute("href")'), href);
    }
    assert.equal(await evaluate('window.adminRequests.filter(path => path === "/api/admin/me").length'), sessionChecks);
    console.log("PASS all five page skeletons; sidebar, header and session remain mounted between pages");
    const spacing = await evaluate('({left:parseFloat(getComputedStyle(document.querySelector("main")).paddingLeft),right:parseFloat(getComputedStyle(document.querySelector("main")).paddingRight),sidebar:document.querySelector(".admin-sidebar").getBoundingClientRect().width})');
    assert.ok(spacing.left <= 20 && spacing.right <= 20);
    assert.equal(spacing.sidebar, 224);
    console.log("PASS compact desktop gutters and sidebar");
    await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await evaluate(`document.querySelector('button[aria-label="Open menu"]').click()`);
    await waitFor('getComputedStyle(document.querySelector(".admin-sidebar")).display !== "none"');
    await evaluate(`document.querySelector('.admin-sidebar nav a[href="/admin/agents"]').click()`);
    await waitFor('location.pathname === "/admin/agents" && getComputedStyle(document.querySelector(".admin-sidebar")).display === "none"');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
    console.log("PASS mobile navigation closes after selection without horizontal overflow");
    await evaluate('Array.from(document.querySelectorAll("header button")).find(el => el.textContent.includes("Sign out")).click()');
    await waitFor('!!document.querySelector("dialog.confirmation-modal[open]")');
    await evaluate('document.querySelector("dialog.confirmation-modal .btn-primary").click()');
    await waitFor('location.pathname === "/" && !!document.querySelector("#site-header")');
    assert.equal(await evaluate('fetch("/api/admin/me").then(r => r.status)'), 401);
    await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
    console.log("PASS header sign-out clears the session and returns to the public website");
} finally {
    socket.close();
}
