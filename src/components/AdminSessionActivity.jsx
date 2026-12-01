"use client";
import { useEffect } from "react";
import { ADMIN_IDLE_MS, startAdminActivity } from "@/lib/admin-activity.mjs";

export function AdminSessionActivity({ userId, onExpired, idleTimeoutMs = ADMIN_IDLE_MS }) {
    useEffect(() => startAdminActivity({ userId, idleTimeoutMs, onExpired: () => onExpired(true) }), [userId, idleTimeoutMs, onExpired]);
    return null;
}
