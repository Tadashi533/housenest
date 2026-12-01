"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, GitCompareArrows, X } from "lucide-react";
import { getProperty } from "@/lib/properties";
import { useHouseNest } from "@/lib/store";
export function CompareTray() {
    const { data, ready, properties, toggleCompare, clearCompare } = useHouseNest();
    const pathname = usePathname();
    const homes = data.compare.map((id) => getProperty(id, properties)).filter((property) => property !== undefined);
    if (!ready || !homes.length || pathname === "/compare" || pathname.startsWith("/checkout"))
        return null;
    return <><div className="h-28 sm:h-24" aria-hidden="true"/><aside aria-label="Your property comparison" className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-3xl rounded-xl border border-border bg-card p-3 shadow-lift sm:inset-x-6 sm:p-4"><div className="flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="hidden h-10 w-10 shrink-0 place-items-center rounded-lg bg-accent text-primary sm:grid"><GitCompareArrows size={21}/></span><div><p className="text-sm text-foreground">Compare your shortlist</p><p className="mt-1 text-[11px] text-muted-foreground" aria-live="polite">{homes.length} of 3 homes selected</p></div></div><div className="hidden items-center gap-2 sm:flex">{homes.map((property) => <div key={property.id} className="relative h-11 w-14"><Image src={property.images[0]} alt={property.title} fill sizes="56px" className="rounded-md object-cover"/><button type="button" onClick={() => toggleCompare(property.id)} aria-label={`Remove ${property.title} from comparison`} className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full border border-border bg-white text-foreground"><X size={12}/></button></div>)}</div><div className="flex shrink-0 items-center gap-2"><button type="button" onClick={clearCompare} aria-label="Clear property comparison" title="Clear comparison" className="grid h-9 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-secondary"><X size={17}/></button><Link href="/compare" className="btn-primary !gap-2 !px-3 !py-2.5 text-xs">Compare <ArrowRight size={14}/></Link></div></div></aside></>;
}
