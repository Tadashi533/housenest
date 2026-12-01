export function enquiryAttempt(payload, previous) {
    const fingerprint = JSON.stringify(payload);
    if (previous?.fingerprint === fingerprint) return previous;
    // getRandomValues also works on local HTTP deployments without randomUUID.
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    const requestId = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    return { fingerprint, requestId };
}

export async function trySendEnquiry(payload) {
    try {
        const response = await fetch("/api/enquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(20000) });
        const result = await response.json().catch(() => ({}));
        if (response.ok && result.ok === true && /^HN-[A-F0-9]{10}$/.test(result.reference || "")) {
            return { ok: true, reference: result.reference, status: result.status, details: result.details };
        }
        return { ok: false, error: result.messages?.error || (typeof result.error === "string" ? result.error : "We couldn't confirm your request. Please try again.") };
    }
    catch {
        return { ok: false, error: "We couldn't connect right now. Please try again." };
    }
}
