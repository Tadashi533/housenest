"use client";
import { toast } from "sonner";
import { useRef, useState } from "react";
import { validationMessage } from "@/lib/validation";

export function ToastForm({ onSubmit, onInputCapture, ...props }) {
    const inFlight = useRef(false);
    const [pending, setPending] = useState(false);
    async function submit(event) {
        event.preventDefault();
        if (inFlight.current) return;
        const form = event.currentTarget;
        for (const field of Array.from(form.elements)) {
            if (!field.willValidate) continue;
            const message = validationMessage(field);
            if (message) {
                field.setAttribute("aria-invalid", "true");
                field.focus();
                toast.error(message, { id: "form-validation" });
                return;
            }
        }
        toast.dismiss("form-validation");
        inFlight.current = true;
        setPending(true);
        try {
            await onSubmit?.(event);
        } catch (error) {
            toast.error(error.message || "We couldn't submit the form. Please try again.");
        } finally {
            inFlight.current = false;
            setPending(false);
        }
    }
    return <form {...props} aria-busy={pending || props["aria-busy"]} noValidate onSubmit={submit} onInputCapture={(event) => {
        if (event.target.willValidate && !validationMessage(event.target)) {
            event.target.removeAttribute("aria-invalid");
            toast.dismiss("form-validation");
        }
        onInputCapture?.(event);
    }}/>;
}
