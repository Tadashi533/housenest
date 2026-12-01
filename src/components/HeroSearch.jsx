"use client";
import { ToastForm } from "@/components/ToastForm";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, MapPin, Search, SlidersHorizontal } from "lucide-react";
import { useHouseNest } from "@/lib/store";
export function HeroSearch() {
    const { cities, properties } = useHouseNest();
    const [q, setQ] = useState("");
    const [focused, setFocused] = useState(false);
    const router = useRouter();
    const suggestions = q.trim() ? Array.from(new Set([...cities, ...properties.map((p) => p.title)])).filter((s) => s.toLowerCase().includes(q.toLowerCase().trim())).slice(0, 5) : [];
    const advancedParams = new URLSearchParams({ filters: "open" });
    if (q.trim())
        advancedParams.set("q", q.trim());
    function search(value = q) {
        const params = new URLSearchParams();
        if (value.trim())
            params.set("q", value.trim());
        setFocused(false);
        router.push(`/properties${params.size ? `?${params.toString()}` : ""}`);
    }
    return <ToastForm onSubmit={(e) => { e.preventDefault(); search(); }} className="hero-search glass fade-up relative mt-6 sm:mt-8 w-full max-w-2xl rounded-lg p-2.5 text-foreground [animation-delay:160ms]">
    <div className="mb-2 flex items-center justify-end px-2 pt-1"><Link href={`/properties?${advancedParams.toString()}`} className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">Advanced search <SlidersHorizontal size={14}/></Link></div>
    <div className="flex flex-col gap-2 sm:flex-row"><div className="relative flex flex-1 items-center gap-3 rounded-lg border border-border bg-white px-4"><Search size={19} className="shrink-0 text-muted-foreground"/><input autoComplete="off" value={q} onChange={(e) => { setQ(e.target.value); setFocused(true); }} onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 150)} placeholder="Search city, neighbourhood, property..." className="h-13 w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground" aria-label="Search for properties"/>
      {focused && suggestions.length > 0 && <div className="absolute left-0 right-0 top-[calc(100%+7px)] z-30 overflow-hidden rounded-lg border border-border bg-white py-1 shadow-lift">{suggestions.map((item) => <button type="button" key={item} onMouseDown={(e) => e.preventDefault()} onClick={() => { setQ(item); search(item); }} className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm hover:bg-secondary"><MapPin size={15} className="text-primary"/>{item}<ArrowUpRight size={14} className="ml-auto text-muted-foreground"/></button>)}</div>}
    </div><button type="submit" className="btn-primary !px-8 !py-3.5"><Search size={17}/>Search homes</button></div>
  </ToastForm>;
}
