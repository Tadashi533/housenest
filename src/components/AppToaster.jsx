"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Toaster } from "sonner";

export function AppToaster() {
    const [host, setHost] = useState(null);
    useEffect(() => {
        // Keep notifications visible above native modal dialogs.
        // Move one stable host so existing notifications survive modal changes.
        const element = document.createElement("div");
        element.dataset.notificationHost = "true";
        const update = () => {
            const target = Array.from(document.querySelectorAll("dialog[open]")).at(-1) || document.body;
            if (element.parentNode !== target) target.appendChild(element);
        };
        update();
        setHost(element);
        const observer = new MutationObserver(update);
        observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open"] });
        return () => { observer.disconnect(); element.remove(); };
    }, []);
    if (!host) return null;
    return createPortal(<Toaster theme="light" position="top-center" closeButton visibleToasts={3} duration={5000} gap={10} offset={24} mobileOffset={16} containerAriaLabel="Notifications" toastOptions={{ className: "app-toast" }}/>, host);
}
