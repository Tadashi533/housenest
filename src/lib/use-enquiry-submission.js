"use client";

import { useRef, useState } from "react";
import { enquiryAttempt, trySendEnquiry } from "@/lib/enquiries";

export function useEnquirySubmission() {
    const [sending, setSending] = useState(false);
    const busy = useRef(false);
    const attempt = useRef(null);

    async function submitEnquiry(payload) {
        if (busy.current) return null;
        busy.current = true;
        setSending(true);
        try {
            attempt.current = enquiryAttempt(payload, attempt.current);
            const result = await trySendEnquiry({ ...payload, requestId: attempt.current.requestId });
            if (result.ok) attempt.current = null;
            return result;
        } catch {
            return { ok: false, error: "We couldn't prepare your request. Please try again." };
        } finally {
            busy.current = false;
            setSending(false);
        }
    }

    return { sending, submitEnquiry };
}
