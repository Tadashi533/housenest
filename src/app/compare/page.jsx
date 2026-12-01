"use client";
import Image from "next/image";
import Link from "next/link";
import { CatalogError } from "@/components/CatalogError";

import { ArrowRight, GitCompareArrows, X } from "lucide-react";
import { useHouseNest } from "@/lib/store";
import { formatPrice } from "@/lib/properties";
import { Recommendations } from "@/components/Recommendations";
export default function ComparePage() {
    const { data, ready, error, properties, toggleCompare, clearCompare } = useHouseNest();
    const items = data.compare.map((id) => properties.find((p) => p.id === id)).filter((p) => p !== undefined);
    const rows = [
        { label: "Price", get: formatPrice }, { label: "Location", get: (p) => p.city }, { label: "Listing", get: (p) => p.type === "sale" ? "For sale" : "For rent" },
        { label: "Property type", get: (p) => p.kind }, { label: "Bedrooms", get: (p) => String(p.beds) }, { label: "Bathrooms", get: (p) => String(p.baths) }, { label: "Floor area", get: (p) => `${p.area} m²` }, { label: "Year built", get: (p) => String(p.year) }, { label: "Features", get: (p) => p.features.join(" · ") },
    ];
    return <><div className="section-shell pt-12"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm font-medium text-primary">Side by side</p><h1 className="page-title mt-2">Compare homes</h1><p className="mt-3 text-sm text-muted-foreground">Compare up to three properties to find your perfect fit.</p></div>{items.length > 0 && <button type="button" className="btn-secondary text-sm" onClick={clearCompare}>Clear comparison</button>}</div>
    {!ready ? <p className="mt-10 text-sm text-muted-foreground">Loading comparison…</p> : error ? <CatalogError className="mt-9"/> : items.length === 0 ? <div className="card-panel mt-10 flex flex-col items-center px-5 py-17 text-center"><GitCompareArrows size={36} className="text-primary"/><h2 className="mt-5 text-xl font-bold">Nothing to compare yet</h2><p className="mt-2 text-sm text-muted-foreground">Tap the compare icon on any property card to add it here.</p><Link href="/properties" className="btn-primary mt-6">Browse homes<ArrowRight size={16}/></Link></div> : <div className="mt-9 overflow-x-auto rounded-lg border border-border bg-white"><table className="w-full table-fixed border-collapse text-sm" style={{ minWidth: Math.max(650, 144 + items.length * 240) }}><colgroup><col className="w-36"/>{items.map((p) => <col key={p.id}/>)}</colgroup><thead><tr><th scope="col" className="border-b border-border bg-secondary/60 p-4 text-left">Details</th>{items.map((p) => <th scope="col" key={p.id} className="border-b border-border p-4 text-left align-top"><div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg"><Image src={p.images[0]} alt={p.title} fill sizes="(max-width: 640px) 240px, 60vw" className="object-cover object-center"/><button type="button" onClick={() => toggleCompare(p.id)} aria-label={`Remove ${p.title}`} className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white"><X size={16}/></button></div><Link href={`/properties/${p.id}`} className="mt-3 block text-base font-bold hover:text-primary">{p.title}</Link><Link href={`/properties/${p.id}`} className="mt-2 inline-flex gap-1 text-xs font-bold text-primary">View details<ArrowRight size={13}/></Link></th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r.label} className="border-b border-border last:border-0"><th scope="row" className="bg-secondary/50 p-4 text-left align-top text-xs font-semibold text-muted-foreground">{r.label}</th>{items.map((p) => <td key={p.id} className="p-4 align-top text-sm">{r.get(p)}</td>)}</tr>)}</tbody></table></div>}
  </div><Recommendations title="Other properties to explore"/></>;
}
