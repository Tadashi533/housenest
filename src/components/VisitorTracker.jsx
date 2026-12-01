"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function VisitorTracker() {
    const pathname = usePathname();
    const lastPath = useRef(null);
    const visitor = useRef(null);
    useEffect(() => {
        if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/api") || lastPath.current === pathname || navigator.doNotTrack === "1") return;
        lastPath.current = pathname;
        try {
            visitor.current ||= localStorage.getItem("housenest-visitor");
            if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(visitor.current || "")) visitor.current = crypto.randomUUID();
            localStorage.setItem("housenest-visitor", visitor.current);
        } catch {
            visitor.current ||= crypto.randomUUID();
        }
        // A visit never blocks navigation or produces a user-facing error.
        fetch("/api/visits", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visitorId: visitor.current, path: pathname }), keepalive: true }).catch(() => {});
    }, [pathname]);
    return null;
}
