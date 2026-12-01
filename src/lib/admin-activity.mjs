export const ADMIN_IDLE_MS = 3 * 60 * 60 * 1000;
export const ADMIN_KEEPALIVE_MS = 60 * 1000;
export const ADMIN_SIGNOUT_KEY = "housenest-admin-signout";
const activityKey = (userId) => `housenest-admin-activity-${userId}`;

export function broadcastAdminSignOut(userId, win = window) {
    try {
        win.localStorage.setItem(ADMIN_SIGNOUT_KEY, JSON.stringify({ userId, at: Date.now() }));
    } catch { /* Session cookies still work if browser storage is unavailable. */ }
}

export function startAdminActivity({ userId, onExpired, idleTimeoutMs = ADMIN_IDLE_MS, win = window, doc = document, fetcher = fetch, now = () => Date.now() }) {
    const key = activityKey(userId);
    let lastActivity = now();
    let confirmedActivity = lastActivity;
    let lastPing = now();
    let lastPublished = 0;
    let inFlight = false;
    let ended = false;
    let stopped = false;

    function sharedActivity() {
        try {
            const value = Number(win.localStorage.getItem(key));
            return Number.isFinite(value) && value > 0 && value <= now() ? value : 0;
        } catch { return 0; }
    }

    function publish(force = false) {
        if (!force && now() - lastPublished < 1000) return;
        lastPublished = now();
        try { win.localStorage.setItem(key, String(lastActivity)); } catch {}
    }

    async function expire(invalidate = true) {
        if (ended || stopped) return;
        ended = true;
        if (invalidate) {
            try {
                await fetcher("/api/admin/logout", { method: "POST", credentials: "same-origin", signal: AbortSignal.timeout(10000) });
            } catch { /* Still return to sign-in if the connection is unavailable. */ }
        }
        if (stopped) return;
        broadcastAdminSignOut(userId, win);
        onExpired();
    }

    function expired() {
        lastActivity = Math.max(lastActivity, sharedActivity());
        if (now() - lastActivity < idleTimeoutMs) return false;
        void expire();
        return true;
    }

    async function keepAlive() {
        if (ended || stopped || inFlight || expired() || lastActivity <= confirmedActivity || now() - lastPing < ADMIN_KEEPALIVE_MS) return;
        inFlight = true;
        lastPing = now();
        const activity = lastActivity;
        try {
            const response = await fetcher("/api/admin/activity", {
                method: "POST", credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(15000),
            });
            if (stopped || ended) return;
            if (response.status === 401) await expire(false);
            else if (response.ok) confirmedActivity = Math.max(confirmedActivity, activity);
        } catch { /* Retry connection failures while the user remains active. */ }
        finally { inFlight = false; }
    }

    function activity() {
        if (ended || stopped || doc.visibilityState === "hidden" || expired()) return;
        lastActivity = now();
        publish();
        void keepAlive();
    }

    function visibility() {
        if (doc.visibilityState === "hidden") publish(true);
        else activity(); // Check the old deadline before treating a returning tab as active.
    }

    function storage(event) {
        if (event.key === key) lastActivity = Math.max(lastActivity, sharedActivity());
        if (event.key !== ADMIN_SIGNOUT_KEY || !event.newValue || ended || stopped) return;
        try {
            if (String(JSON.parse(event.newValue).userId) === String(userId)) {
                ended = true;
                onExpired();
            }
        } catch {}
    }

    const unauthorized = () => { void expire(false); };
    const events = ["pointerdown", "pointermove", "keydown", "scroll", "wheel", "touchstart"];
    for (const event of events) win.addEventListener(event, activity, { passive: true, capture: true });
    win.addEventListener("focus", activity);
    win.addEventListener("storage", storage);
    win.addEventListener("housenest:unauthorized", unauthorized);
    doc.addEventListener("visibilitychange", visibility);
    publish(true);
    const timer = win.setInterval(() => {
        if (!ended && !stopped && !expired()) void keepAlive();
    }, 15000);

    return () => {
        stopped = true;
        win.clearInterval(timer);
        for (const event of events) win.removeEventListener(event, activity, { capture: true });
        win.removeEventListener("focus", activity);
        win.removeEventListener("storage", storage);
        win.removeEventListener("housenest:unauthorized", unauthorized);
        doc.removeEventListener("visibilitychange", visibility);
    };
}
