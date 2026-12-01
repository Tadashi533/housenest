import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

// Use a dedicated local Edge/Chromium profile, not a personal browser tab.
const base = process.argv[2] || "http://localhost:3000";
const debug = process.argv[3] || "http://127.0.0.1:9224";
const tabs = await (await fetch(`${debug}/json/list`)).json();
const tab = tabs.find((item) => item.type === "page" && item.url === "about:blank") || tabs.find((item) => item.type === "page" && item.url.startsWith(base));
assert.ok(tab, "Open a dedicated browser with remote debugging enabled");
const socket = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let nextId = 0;
const pending = new Map();
const receipts = new Set();
const errors = [];
const appContexts = new Set();
socket.onmessage = ({ data }) => {
    const result = JSON.parse(data);
    if (result.method === "Runtime.executionContextCreated") {
        const context = result.params.context;
        if (context.auxData?.isDefault && context.origin === new URL(base).origin) appContexts.add(context.id);
    }
    if (result.method === "Runtime.executionContextDestroyed") appContexts.delete(result.params.executionContextId);
    if (result.method === "Runtime.consoleAPICalled") {
        for (const arg of result.params.args) {
            if (typeof arg.value === "string" && arg.value.startsWith("FLOW_RECEIPT:")) receipts.add(arg.value.slice(13));
        }
    }
    // Check application exceptions, excluding isolated browser-extension worlds.
    if (result.method === "Runtime.exceptionThrown" && appContexts.has(result.params.exceptionDetails.executionContextId)) errors.push(result.params.exceptionDetails.exception?.description || result.params.exceptionDetails.text);
    const handler = pending.get(result.id);
    if (!handler) return;
    pending.delete(result.id);
    clearTimeout(handler.timer);
    result.error ? handler.reject(new Error(result.error.message)) : handler.resolve(result.result);
};
function send(method, params = {}) {
    return new Promise((resolve, reject) => {
        const id = ++nextId;
        const timer = setTimeout(() => { pending.delete(id); reject(new Error(`Timed out: ${method}`)); }, 30000);
        pending.set(id, { resolve, reject, timer });
        socket.send(JSON.stringify({ id, method, params }));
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
        await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`Timed out: ${expression}`);
}
async function navigate(path, condition) {
    await send("Page.navigate", { url: new URL(path, base).href });
    await waitFor(`location.pathname === ${JSON.stringify(new URL(path, base).pathname)} && document.readyState === "complete" && (${condition})`);
}
async function setValue(name, value) {
    await evaluate(`(() => { const el = document.querySelector('input[name="${name}"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event("input", { bubbles: true })); })()`);
}
async function contactDetails() {
    await setValue("name", "HouseNest Flow Check");
    await setValue("email", "flow-check@example.invalid");
    await setValue("phone", "+265991234567");
    await evaluate('document.querySelector("input[name=acknowledgement]").click()');
}

let injection;
try {
    await send("Page.enable");
    await send("Runtime.enable");
    ({ identifier: injection } = await send("Page.addScriptToEvaluateOnNewDocument", { source: `
        Object.defineProperty(navigator, 'doNotTrack', {value:'1', configurable:true});
        window.flowCalls = [];
        const originalFetch = window.fetch;
        window.fetch = async function(input, options) {
            const path = String(input);
            if (path === '/api/properties' && sessionStorage.getItem('flow-fail-catalog')) return new Response(JSON.stringify({error:'Temporarily unavailable'}), {status:503});
            const response = await originalFetch.call(this, input, options);
            if (path === '/api/properties' && sessionStorage.getItem('flow-hide-property')) {
                const data = await response.clone().json();
                return new Response(JSON.stringify({...data, items:data.items.filter(p => p.id !== sessionStorage.getItem('flow-hide-property'))}), {status:200, headers:{'Content-Type':'application/json'}});
            }
            if (path === '/api/enquiries') {
                const data = await response.clone().json();
                window.flowCalls.push({body:JSON.parse(options.body), status:response.status, reference:data.reference});
                if (data.reference) console.debug('FLOW_RECEIPT:' + data.reference);
                if (window.dropNextEnquiryResponse) { window.dropNextEnquiryResponse = false; throw new TypeError('Simulated lost response'); }
            }
            return response;
        };
    ` }));
    const { items } = await (await fetch(new URL("/api/properties", base))).json();
    const sale = items.find((p) => p.type === "sale");
    const rent = items.find((p) => p.type === "rent");
    assert.ok(sale && rent, "Need published sale and rental listings");

    await navigate("/orders", 'document.body.textContent.includes("My property enquiries") && !document.body.textContent.includes("Loading enquiries")');
    // This is a dedicated test profile; make repeated runs independent.
    await evaluate('localStorage.removeItem("housenest-v2")');

    await navigate("/properties?type=rent", '!!document.querySelector(\'a[href="/checkout?property=' + rent.id + '"]\')');
    await evaluate(`document.querySelector('a[href="/checkout?property=${rent.id}"]').click()`);
    await waitFor('!!document.querySelector("input[name=moveIn]")');
    await evaluate('document.querySelector("form").requestSubmit()');
    await waitFor('document.querySelector("input[name=name]").getAttribute("aria-invalid") === "true"');
    assert.equal(await evaluate('document.activeElement.name'), "name");
    await contactDetails();
    const moveIn = await evaluate('(() => { const d=new Date(); d.setDate(d.getDate()+7); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; })()');
    await setValue("moveIn", moveIn);
    await setValue("occupants", "2");
    await evaluate('window.dropNextEnquiryResponse = true; document.querySelector("form").requestSubmit()');
    await waitFor('window.flowCalls.length === 1 && !document.querySelector("form button").disabled');
    assert.equal(await evaluate('location.pathname'), "/checkout");
    await evaluate('document.querySelector("form").requestSubmit()');
    await waitFor('location.pathname === "/checkout/success" && document.body.textContent.includes("Rental enquiry received")');
    const rentalCalls = await evaluate('window.flowCalls');
    assert.equal(rentalCalls.length, 2);
    assert.equal(rentalCalls[0].status, 201);
    assert.equal(rentalCalls[1].status, 200);
    assert.equal(rentalCalls[0].reference, rentalCalls[1].reference);
    assert.equal(rentalCalls[0].body.requestId, rentalCalls[1].body.requestId);
    const rentalRef = rentalCalls[0].reference;
    assert.equal(await evaluate('document.body.textContent.includes("12 months") && document.body.textContent.includes("2 occupant(s)")'), true);
    await navigate(`/checkout/success?ref=${rentalRef}`, 'document.body.textContent.includes("Rental enquiry received")');
    console.log("PASS rental entry, validation, lost-response retry without duplicates, receipt and reload");

    await navigate(`/properties/${sale.id}`, '!!Array.from(document.querySelectorAll("button")).find(el => el.textContent.includes("Add to purchase basket"))');
    await evaluate('Array.from(document.querySelectorAll("button")).find(el => el.textContent.includes("Add to purchase basket")).click()');
    await navigate("/cart", `!!document.querySelector('a[href="/checkout?property=${sale.id}"]')`);
    await evaluate(`document.querySelector('a[href="/checkout?property=${sale.id}"]').click()`);
    await waitFor('!!document.querySelector("input[name=offerAmount]")');
    await contactDetails();
    await setValue("offerAmount", "0");
    await evaluate('document.querySelector("form").requestSubmit()');
    await waitFor('document.querySelector("input[name=offerAmount]").getAttribute("aria-invalid") === "true"');
    assert.equal(await evaluate('window.flowCalls.length'), 0);
    await setValue("offerAmount", "120000.50");
    await evaluate('document.querySelector("form").requestSubmit(); document.querySelector("form").requestSubmit()');
    await waitFor('location.pathname === "/checkout/success" && document.body.textContent.includes("Purchase enquiry received")');
    assert.equal(await evaluate('window.flowCalls.length'), 1);
    assert.equal(await evaluate('JSON.parse(localStorage.getItem("housenest-v2")).offers[0].offerAmount'), 120000.5);
    const purchaseRef = await evaluate('window.flowCalls[0].reference');
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem("housenest-v2")).cart.includes(${JSON.stringify(sale.id)})`), false);
    console.log("PASS basket to purchase, invalid price, double-submit protection, receipt and basket cleanup");

    await evaluate(`sessionStorage.setItem('flow-hide-property', ${JSON.stringify(sale.id)})`);
    await navigate("/orders", 'document.body.textContent.includes("My property enquiries") && !document.body.textContent.includes("Loading enquiries")');
    assert.equal(await evaluate(`document.body.textContent.includes(${JSON.stringify(sale.title)}) && document.body.textContent.includes(${JSON.stringify(purchaseRef)}) && document.body.textContent.includes(${JSON.stringify(rentalRef)})`), true);
    await navigate(`/checkout/success?ref=${purchaseRef}`, 'document.body.textContent.includes("Purchase enquiry received")');
    assert.equal(await evaluate(`document.body.textContent.includes(${JSON.stringify(sale.title)})`), true);
    await evaluate('sessionStorage.setItem("flow-fail-catalog", "1")');
    await navigate(`/checkout?property=${rent.id}`, '!!document.querySelector("[role=alert]")');
    assert.match(await evaluate('document.querySelector("[role=alert]").textContent'), /unavailable|load/i);
    await navigate("/orders", `document.body.textContent.includes(${JSON.stringify(purchaseRef)})`);
    assert.equal(await evaluate('JSON.parse(localStorage.getItem("housenest-v2")).offers.length'), 2);
    await evaluate('sessionStorage.removeItem("flow-fail-catalog"); sessionStorage.removeItem("flow-hide-property")');
    await navigate("/checkout?property=missing-listing", 'document.body.textContent.includes("Choose an available home")');
    await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    for (const property of [rent, sale]) {
        await navigate(`/checkout?property=${property.id}`, '!!document.querySelector("input[name=name]")');
        assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true, "Mobile checkout overflows horizontally");
    }
    assert.deepEqual(errors, [], "Unexpected browser errors");
    console.log("PASS history survives unpublished listings and service failure; unavailable listings and mobile checkout; no browser exceptions");
} finally {
    if (injection) await send("Page.removeScriptToEvaluateOnNewDocument", { identifier: injection }).catch(() => {});
    await evaluate('sessionStorage.removeItem("flow-fail-catalog"); sessionStorage.removeItem("flow-hide-property")').catch(() => {});
    socket.close();
    const cleanup = spawnSync(process.env.HOUSENEST_PHP || "php", ["backend/scripts/check-enquiries.php", "--cleanup-browser"], { input: JSON.stringify([...receipts]), encoding: "utf8", windowsHide: true });
    assert.equal(cleanup.status, 0, cleanup.stderr || cleanup.error?.message || "Browser fixture cleanup failed");
    process.stdout.write(cleanup.stdout);
}
