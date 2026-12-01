import assert from "node:assert/strict";
import test from "node:test";
import { ADMIN_IDLE_MS, ADMIN_SIGNOUT_KEY, startAdminActivity } from "../src/lib/admin-activity.mjs";

class FakeWindow extends EventTarget {
    timers = new Set();
    constructor(storage = new Map()) {
        super();
        this.localStorage = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
    }
    setInterval(callback) { this.timers.add(callback); return callback; }
    clearInterval(callback) { this.timers.delete(callback); }
    tick() { for (const callback of this.timers) callback(); }
}
const settle = () => new Promise((resolve) => setImmediate(resolve));
function setup({ storage, clock = { value: 1000000 }, fetcher } = {}) {
    const win = new FakeWindow(storage);
    const doc = new EventTarget();
    doc.visibilityState = "visible";
    const calls = [];
    let expired = 0;
    const stop = startAdminActivity({ userId: 1, win, doc, now: () => clock.value, onExpired: () => expired++,
        fetcher: async (path) => { calls.push(path); return fetcher ? fetcher(path) : { ok: true, status: 200 }; } });
    return { win, doc, calls, clock, stop, get expired() { return expired; },
        async advance(ms) { clock.value += ms; win.tick(); await settle(); },
        async activity(type = "keydown") { win.dispatchEvent(new Event(type)); await settle(); } };
}

test("an idle dashboard does not send keepalives and expires only at three hours", async () => {
    const env = setup();
    await env.advance(ADMIN_IDLE_MS - 1);
    assert.deepEqual(env.calls, []);
    assert.equal(env.expired, 0);
    await env.advance(1);
    assert.deepEqual(env.calls, ["/api/admin/logout"]);
    assert.equal(env.expired, 1);
    await env.advance(60000);
    assert.equal(env.expired, 1);
    env.stop();
});

test("keyboard, pointer and scrolling activity keep an editor signed in beyond three hours", async () => {
    const env = setup();
    for (let i = 0; i < 12; i++) {
        await env.advance(30 * 60 * 1000);
        await env.activity(["keydown", "pointermove", "scroll"][i % 3]);
    }
    assert.equal(env.expired, 0);
    assert.equal(env.calls.filter((path) => path.endsWith("activity")).length, 12);
    await env.advance(ADMIN_IDLE_MS - 1);
    assert.equal(env.expired, 0);
    await env.advance(1);
    assert.equal(env.expired, 1);
    env.stop();
});

test("frequent events are throttled, and background timers stop renewing after activity is acknowledged", async () => {
    const env = setup();
    await env.advance(60000);
    await env.activity();
    for (let i = 0; i < 20; i++) await env.activity("pointermove");
    assert.equal(env.calls.length, 1);
    await env.advance(60000);
    assert.equal(env.calls.length, 1);
    env.stop();
});

test("temporary backend failures do not log out an active administrator", async () => {
    let status = 503;
    const env = setup({ fetcher: async () => ({ ok: status === 200, status }) });
    await env.advance(60000);
    await env.activity();
    assert.equal(env.expired, 0);
    status = 200;
    await env.advance(60000);
    assert.equal(env.calls.length, 2);
    assert.equal(env.expired, 0);
    env.stop();
});

test("a tab returning after three idle hours cannot revive the session", async () => {
    const env = setup();
    env.clock.value += ADMIN_IDLE_MS;
    await env.activity("focus");
    assert.deepEqual(env.calls, ["/api/admin/logout"]);
    assert.equal(env.expired, 1);
    env.stop();
});

test("activity in another tab prevents a false idle logout", async () => {
    const storage = new Map();
    const clock = { value: 1000000 };
    const first = setup({ storage, clock });
    const second = setup({ storage, clock });
    clock.value += 2 * 60 * 60 * 1000;
    await second.activity();
    clock.value += 60 * 60 * 1000;
    first.win.tick();
    await settle();
    assert.equal(first.expired, 0);
    assert.equal(second.expired, 0);
    first.stop(); second.stop();
});

test("sign-out from another tab is applied immediately", async () => {
    const env = setup();
    const event = new Event("storage");
    Object.assign(event, { key: ADMIN_SIGNOUT_KEY, newValue: JSON.stringify({ userId: 1, at: env.clock.value }) });
    env.win.dispatchEvent(event);
    assert.equal(env.expired, 1);
    assert.deepEqual(env.calls, []);
    env.stop();
});

test("server expiry redirects without retrying or reviving authentication", async () => {
    const env = setup({ fetcher: async () => ({ ok: false, status: 401 }) });
    await env.advance(60000);
    await env.activity();
    assert.equal(env.expired, 1);
    assert.deepEqual(env.calls, ["/api/admin/activity"]);
    env.stop();
});

test("blocked browser storage and unmounting do not break session tracking", async () => {
    const env = setup();
    env.win.localStorage.getItem = () => { throw new Error("Blocked"); };
    env.win.localStorage.setItem = () => { throw new Error("Blocked"); };
    await env.advance(60000);
    await env.activity();
    assert.equal(env.expired, 0);
    env.stop();
    await env.advance(ADMIN_IDLE_MS);
    await env.activity();
    assert.equal(env.expired, 0);
    assert.equal(env.calls.length, 1);
});
