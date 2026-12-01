"use client";
import { ToastForm } from "@/components/ToastForm";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, RotateCcw, Search, X } from "lucide-react";
import { amenityOptions, filterProperties } from "@/lib/properties";
export function PropertyFilters({ filters, onApply, onClose, properties, cities, kinds }) {
    const [draft, setDraft] = useState(filters);
    const dialogRef = useRef(null);
    const inputRef = useRef(null);
    const invalidBudget = !!(draft.min && draft.max && draft.min > draft.max);
    const matches = filterProperties(properties, draft).length;
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog)
            return;
        const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        dialog.showModal();
        inputRef.current?.focus();
        return () => { dialog.close(); document.body.style.overflow = previousOverflow; previousFocus?.focus(); };
    }, []);
    function update(key, value) { setDraft((previous) => ({ ...previous, [key]: value })); }
    return <dialog ref={dialogRef} id="property-filters" aria-labelledby="property-filters-title" className="filter-dialog" onKeyDown={(event) => {
            if (event.key !== "Tab")
                return;
            const controls = event.currentTarget.querySelectorAll("button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]");
            const first = controls[0];
            const last = controls[controls.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last?.focus();
            }
            else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first?.focus();
            }
        }} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => {
            if (event.target !== event.currentTarget)
                return;
            const bounds = event.currentTarget.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)
                onClose();
        }}>
    <ToastForm onSubmit={(event) => {
            event.preventDefault();
            if (invalidBudget) {
                toast.error("Maximum price must be at least the minimum price.", { id: "form-validation" });
                return;
            }
            onApply(draft);
        }} className="p-5 sm:p-7">
      <div className="mb-6 flex items-start justify-between gap-4"><div><p className="text-xs text-primary">Make room for what matters</p><h2 id="property-filters-title" className="mt-1 text-2xl">Find your next home</h2></div><button type="button" onClick={onClose} aria-label="Close filters" className="nav-icon -mr-2 -mt-2"><X size={21}/></button></div>
      <fieldset><legend className="field-label">I&apos;m looking to</legend><div className="mb-5 flex rounded-lg bg-secondary p-1">{[undefined, "sale", "rent"].map((type) => <button key={type || "all"} type="button" aria-pressed={draft.type === type} onClick={() => update("type", type)} className={`flex-1 rounded-md px-3 py-2.5 text-sm ${draft.type === type ? "bg-white text-primary shadow-sm" : "text-muted-foreground"}`}>{type === "sale" ? "Buy" : type === "rent" ? "Rent" : "All homes"}</button>)}</div></fieldset>
      <label className="mb-5 block"><span className="field-label">Location or keyword</span><span className="relative block"><Search size={17} className="absolute left-3 top-3.5 text-muted-foreground"/><input ref={inputRef} value={draft.q || ""} onChange={(event) => update("q", event.target.value)} className="field !pl-10" placeholder="City, neighbourhood or a feature you love"/></span></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label><span className="field-label">City</span><select className="field" value={draft.city || ""} onChange={(event) => update("city", event.target.value || undefined)}><option value="">All cities</option>{cities.map((city) => <option key={city}>{city}</option>)}</select></label>
        <label><span className="field-label">Property type</span><select className="field" value={draft.kind || ""} onChange={(event) => update("kind", kinds.find((kind) => kind === event.target.value))}><option value="">Any property type</option>{kinds.map((kind) => <option key={kind}>{kind}</option>)}</select></label>
        <label><span className="field-label">Bedrooms</span><select className="field" value={draft.beds || ""} onChange={(event) => update("beds", Number(event.target.value) || undefined)}><option value="">Any bedrooms</option>{[1, 2, 3, 4, 5].map((number) => <option key={number} value={number}>{number}+ bedrooms</option>)}</select></label>
        <label><span className="field-label">Bathrooms</span><select className="field" value={draft.baths || ""} onChange={(event) => update("baths", Number(event.target.value) || undefined)}><option value="">Any bathrooms</option>{[1, 2, 3, 4].map((number) => <option key={number} value={number}>{number}+ bathrooms</option>)}</select></label>
        <label><span className="field-label">Minimum price (MWK){draft.type === "rent" ? " / month" : ""}</span><input type="number" min="0" step="1" className="field" placeholder="No minimum" value={draft.min ?? ""} onChange={(event) => update("min", Number(event.target.value) || undefined)}/></label>
        <label><span className="field-label">Maximum price (MWK){draft.type === "rent" ? " / month" : ""}</span><input type="number" min={draft.min || 0} step="1" className="field" placeholder="No maximum" value={draft.max ?? ""} onChange={(event) => update("max", Number(event.target.value) || undefined)} aria-invalid={invalidBudget || undefined}/></label>
      </div>
      {!draft.type && (draft.min || draft.max) && <p className="mt-3 text-xs leading-5 text-muted-foreground">Choose Buy or Rent to compare budgets on the same basis. Rental prices are per month.</p>}
      <fieldset className="mt-6 border-t border-border pt-5"><legend className="field-label pt-5">A few must-haves</legend><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{amenityOptions.map((option) => <label key={option.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-3 text-xs ${draft.amenities?.includes(option.id) ? "border-primary bg-accent text-accent-foreground" : "border-border"}`}><input type="checkbox" className="accent-[#168467]" checked={draft.amenities?.includes(option.id) || false} onChange={(event) => update("amenities", event.target.checked ? [...(draft.amenities || []), option.id] : draft.amenities?.filter((id) => id !== option.id))}/>{option.label}</label>)}</div></fieldset>
      <div className="sticky -bottom-5 -mx-5 -mb-5 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-5 py-4 sm:-bottom-7 sm:-mx-7 sm:-mb-7 sm:px-7"><button type="button" onClick={() => setDraft({ sort: draft.sort })} className="inline-flex items-center gap-2 px-2 py-2 text-sm text-muted-foreground hover:text-primary"><RotateCcw size={15}/>Reset filters</button><button type="submit" className="btn-primary text-sm">Show {matches} {matches === 1 ? "home" : "homes"}<ArrowRight size={16}/></button></div>
    </ToastForm>
  </dialog>;
}
