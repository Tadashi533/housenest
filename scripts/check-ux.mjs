import assert from "node:assert/strict";

// Run with a local Chromium/Edge debugging endpoint; no browser package needed.
const base = process.argv[2] || "http://localhost:3000";
const debug = process.argv[3] || "http://127.0.0.1:9224";
const tabs = await (await fetch(`${debug}/json/list`)).json();
const tab = tabs.find((item) => item.type === "page");
assert.ok(tab, "Open a blank browser tab with remote debugging enabled");
const socket = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let nextId = 0;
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
        const id = ++nextId;
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
    });
}
async function evaluate(expression) {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text + ": " + result.exceptionDetails.exception?.description);
    return result.result.value;
}
async function waitFor(expression) {
    const end = Date.now() + 15000;
    while (Date.now() < end) {
        if (await evaluate(expression)) return;
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`Timed out: ${expression}`);
}
async function navigate(path) {
    await send("Page.navigate", { url: new URL(path, base).href });
    await waitFor('document.readyState === "complete" && !!document.querySelector("form")');
    // Wait for client hydration and initial catalogue requests.
    await new Promise((resolve) => setTimeout(resolve, 700));
}
async function setValue(selector, value) {
    await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event("input", { bubbles: true })); })()`);
}
async function submitRequired(selector = "form") {
    await evaluate(`document.querySelector(${JSON.stringify(selector)}).requestSubmit()`);
    await waitFor('!!document.querySelector("[data-sonner-toast][data-type=error]")');
    const state = await evaluate(`({ invalid: document.activeElement.getAttribute("aria-invalid"), message: document.querySelector("[data-sonner-toast] [data-title]")?.textContent, noValidate: document.querySelector(${JSON.stringify(selector)}).noValidate })`);
    assert.equal(state.invalid, "true");
    assert.equal(state.noValidate, true);
    assert.match(state.message, /required|valid|least|acknowledgement/i);
    return state.message;
}

try {
    await send("Page.enable");
    await navigate("/admin/login");
    assert.match(await submitRequired(), /Email address is required/);
    await setValue('input[type="email"]', "invalid");
    assert.match(await submitRequired(), /valid email/);
    await setValue('input[type="email"]', "admin@example.com");
    assert.match(await submitRequired(), /Password is required/);
    await setValue('input[type="password"]', "wrong-password");
    await evaluate('document.querySelector("form").requestSubmit()');
    await waitFor('Array.from(document.querySelectorAll("[data-sonner-toast] [data-title]")).some(el => /do not match/i.test(el.textContent))');
    assert.equal(await evaluate('document.querySelector("form [role=alert]") === null'), true);
    console.log("PASS login: required fields, invalid email, focused field and server error toast");

    for (const path of ["/contact", "/sell"]) {
        await navigate(path);
        assert.match(await submitRequired(), /Full name is required/);
        await setValue('input[name="name"]', "   ");
        assert.match(await submitRequired(), /Full name is required/);
    }
    console.log("PASS contact and valuation forms: required fields and whitespace validation");

    const catalog = await (await fetch(new URL("/api/properties", base))).json();
    const property = catalog.items.find((p) => p.type === "sale");
    assert.ok(property);
    await navigate(`/properties/${property.id}`);
    assert.match(await submitRequired(), /Full name is required/);
    await navigate(`/checkout?property=${property.id}`);
    assert.match(await submitRequired(), /Full name is required/);
    console.log("PASS viewing and purchase forms: toast validation");

    await navigate("/properties?filters=open");
    await waitFor('!!document.querySelector("dialog[open] form")');
    await setValue('dialog input[placeholder="No minimum"]', "100");
    await setValue('dialog input[placeholder="No maximum"]', "10");
    await submitRequired("dialog form");
    assert.equal(await evaluate('!!document.querySelector("dialog[open] [data-sonner-toaster]")'), true);
    assert.equal(await evaluate('document.querySelector("#budget-error") === null'), true);
    console.log("PASS budget validation: toast appears inside the modal top layer");

    if (process.env.HOUSENEST_ADMIN_EMAIL && process.env.HOUSENEST_ADMIN_PASSWORD) {
        await evaluate('document.querySelector("dialog[open]")?.close()');
        const credentials = { email: process.env.HOUSENEST_ADMIN_EMAIL, password: process.env.HOUSENEST_ADMIN_PASSWORD };
        assert.equal(await evaluate(`fetch("/api/admin/login", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(${JSON.stringify(credentials)})}).then(r => r.ok)`), true);
        for (const [path, button] of [["/admin/properties", "Add property"], ["/admin/agents", "Add agent"]]) {
            await send("Page.navigate", { url: new URL(path, base).href });
            await waitFor('!!Array.from(document.querySelectorAll("button, a")).find(el => /Add (a )?property|Add agent/.test(el.textContent))');
            await evaluate('Array.from(document.querySelectorAll("button, a")).find(el => /Add (a )?property|Add agent/.test(el.textContent)).click()');
            await waitFor('!!document.querySelector("form")');
            await submitRequired();
        }
        await navigate("/admin/profile");
        await submitRequired("form:last-of-type");
        await setValue('form:last-of-type input[name="currentPassword"]', "example");
        await setValue('form:last-of-type input[name="newPassword"]', "short");
        await setValue('form:last-of-type input[name="confirmPassword"]', "short");
        assert.match(await submitRequired("form:last-of-type"), /at least 12/);
        await evaluate('fetch("/api/admin/logout", {method:"POST"})');
        console.log("PASS admin property, agent, profile and password forms: required and minimum length validation");
    }
} finally {
    socket.close();
}
