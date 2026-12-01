"use client";
import Link from "next/link";
import Image from "next/image";
import { BedDouble, Bath, MapPin, Maximize2, Heart, ShoppingBag, GitCompareArrows, ArrowUpRight } from "lucide-react";
import { formatPrice } from "@/lib/properties";
import { useHouseNest } from "@/lib/store";
export function PropertyCard({ p }) {
    const { data, toggleSaved, toggleCart, toggleCompare } = useHouseNest();
    const saved = data.saved.includes(p.id);
    const cart = data.cart.includes(p.id);
    const compared = data.compare.includes(p.id);
    return <article className="group min-w-0 overflow-hidden rounded-xl border border-border/70 bg-card transition-shadow hover:shadow-soft">
    <div className="relative aspect-[3/2] overflow-hidden bg-secondary">
      <Link href={`/properties/${p.id}`} aria-label={`View ${p.title}`} className="block h-full"><Image src={p.images[0]} alt={p.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.02]"/></Link>
      <span className="glass absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold">{p.type === "sale" ? "For sale" : "For rent"}</span>
      <button type="button" onClick={() => toggleSaved(p.id)} aria-pressed={saved} aria-label={saved ? "Remove from saved homes" : "Save this home"} title={saved ? "Unsave" : "Save"} className="glass absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full transition-transform hover:scale-105 active:scale-90"><Heart size={17} className={saved ? "fill-red-500 text-red-500" : ""}/></button>
    </div>
    <div className="p-4">
      <div className="flex items-center justify-between gap-2"><span className="text-[clamp(1rem,1.45vw,1.25rem)] font-bold tracking-tight">{formatPrice(p)}</span><span className="rounded-full bg-secondary px-2 py-1 text-[10px] font-semibold text-muted-foreground">{p.kind}</span></div>
      <Link href={`/properties/${p.id}`} className="mt-1 block text-sm font-semibold hover:text-primary">{p.title}</Link>
      <p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground"><MapPin size={13} className="shrink-0"/> <span className="truncate">{p.address}</span></p>
      <div className="mt-4 flex flex-wrap gap-x-3 gap-y-2 border-t border-border pt-3 text-[11px] font-medium text-muted-foreground"><span className="flex items-center gap-1"><BedDouble size={14}/>{p.beds} Beds</span><span className="flex items-center gap-1"><Bath size={14}/>{p.baths} Baths</span><span className="flex items-center gap-1"><Maximize2 size={14}/>{p.area} m²</span></div>
      <Link href={`/properties/${p.id}`} aria-label={`View details of ${p.title}`} className="btn-secondary mt-4 w-full !justify-between !px-3 !py-2.5 text-xs">View details <ArrowUpRight size={16}/></Link>
      <div className="mt-3 flex items-center gap-2">
        {p.type === "sale" ? <button type="button" onClick={() => toggleCart(p.id)} className={cart ? "btn-secondary min-w-0 flex-1 !px-2 !gap-1.5 !py-2 text-[11px]" : "btn-primary min-w-0 flex-1 !px-2 !gap-1.5 !py-2 text-[11px]"}><ShoppingBag size={14}/>{cart ? "In basket" : "Add to basket"}</button> : <Link href={`/checkout?property=${p.id}`} className="btn-primary min-w-0 flex-1 !px-2 !gap-1.5 !py-2 text-[11px]">Enquire to rent <ArrowUpRight size={14}/></Link>}
        <button type="button" onClick={() => toggleCompare(p.id)} aria-pressed={compared} title="Compare home" aria-label={compared ? "Remove from comparison" : "Add to comparison"} className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition-colors hover:bg-secondary ${compared ? "border-primary bg-accent text-primary" : "border-border"}`}><GitCompareArrows size={16}/></button>
      </div>
    </div>
  </article>;
}

