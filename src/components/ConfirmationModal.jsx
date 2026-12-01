"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertTriangle, LogOut } from "lucide-react";
import { toast } from "sonner";

const ConfirmationContext = createContext(null);

export function ConfirmationProvider({ children }) {
    const [request, setRequest] = useState(null);
    const [pending, setPending] = useState(false);
    const busy = useRef(false);
    const dialog = useRef(null);
    const confirm = useCallback(options => {
        if (!busy.current) setRequest(options);
    }, []);
    useEffect(() => {
        if (!request) return;
        const element = dialog.current;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        element.showModal();
        return () => {
            element.close();
            document.body.style.overflow = previousOverflow;
        };
    }, [request]);
    const cancel = () => {
        if (!busy.current) setRequest(null);
    };
    async function accept() {
        if (!request || busy.current) return;
        busy.current = true;
        setPending(true);
        try {
            await request.action();
            setRequest(null);
        } catch (error) {
            toast.error(error.message || "We couldn't complete this action. Please try again.");
        } finally {
            busy.current = false;
            setPending(false);
        }
    }
    const Icon = request?.danger ? AlertTriangle : LogOut;
    return <ConfirmationContext.Provider value={confirm}>
      {children}
      <dialog ref={dialog} className="confirmation-modal" role="alertdialog" aria-modal="true" aria-labelledby="confirmation-title" aria-describedby="confirmation-description" aria-busy={pending} onCancel={event => { event.preventDefault(); cancel(); }} onClick={event => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) cancel();
      }}>
        <div className={`mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl ${request?.danger ? "bg-red-50 text-red-600" : "bg-accent text-primary"}`}><Icon size={23} aria-hidden="true"/></div>
        <h2 id="confirmation-title" className="text-xl font-semibold">{request?.title}</h2>
        <p id="confirmation-description" className="mt-3 text-sm leading-6 text-muted-foreground">{request?.description}</p>
        <div className="mt-7 flex justify-end gap-3">
          <button type="button" autoFocus disabled={pending} onClick={cancel} className="btn-secondary">Cancel</button>
          <button type="button" disabled={pending} onClick={accept} className={request?.danger ? "confirmation-danger" : "btn-primary"}>{pending ? "Please wait…" : request?.confirmLabel}</button>
        </div>
      </dialog>
    </ConfirmationContext.Provider>;
}

export function useConfirmation() {
    const confirm = useContext(ConfirmationContext);
    if (!confirm) throw new Error("Dashboard confirmations require ConfirmationProvider.");
    return confirm;
}
