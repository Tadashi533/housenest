"use client";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";

export function RowActions({ label, editHref, onEdit, destructiveLabel = "Remove", onRemove, destructiveIcon: DestructiveIcon = Trash2 }) {
    const id = useId();
    const panel = useRef(null);
    const [open, setOpen] = useState(false);
    const [position, setPosition] = useState({ top: 0, left: 0 });
    useEffect(() => {
        if (!open) return;
        const close = () => panel.current?.hidePopover();
        window.addEventListener("resize", close);
        window.addEventListener("scroll", close, true);
        return () => {
            window.removeEventListener("resize", close);
            window.removeEventListener("scroll", close, true);
        };
    }, [open]);
    return <>
      <button type="button" popoverTarget={id} aria-label={`Actions for ${label}`} aria-expanded={open} aria-controls={id} className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-secondary hover:text-foreground" onClick={event => {
          const bounds = event.currentTarget.getBoundingClientRect();
          setPosition({ left: Math.max(8, Math.min(bounds.right - 176, window.innerWidth - 184)), top: bounds.bottom + 110 > window.innerHeight ? Math.max(8, bounds.top - 104) : bounds.bottom + 6 });
      }}><MoreHorizontal size={21} aria-hidden="true"/></button>
      <div ref={panel} id={id} popover="auto" role="group" aria-label={`Actions for ${label}`} className="property-actions-popover" style={position} onToggle={event => setOpen(event.nativeEvent.newState === "open")}>
        {editHref ? <Link href={editHref} onClick={() => panel.current?.hidePopover()} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition hover:bg-secondary"><Pencil size={16} aria-hidden="true"/>Edit</Link> : <button type="button" onClick={() => { panel.current?.hidePopover(); onEdit?.(); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-foreground transition hover:bg-secondary"><Pencil size={16} aria-hidden="true"/>Edit</button>}
        <button type="button" onClick={() => { panel.current?.hidePopover(); onRemove(); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"><DestructiveIcon size={16} aria-hidden="true"/>{destructiveLabel}</button>
      </div>
    </>;
}
