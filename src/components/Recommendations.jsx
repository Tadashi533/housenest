"use client";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { recommendedProperties } from "@/lib/properties";
import { PropertyCard } from "@/components/PropertyCard";
import { useHouseNest } from "@/lib/store";
export function Recommendations({ excludeId, title }) {
    const { data, ready, error, properties } = useHouseNest();
    const anchor = excludeId || data.recent[0] || data.saved[0] || properties[0]?.id;
    const matches = recommendedProperties(properties, anchor, 5).filter((p) => p.id !== excludeId).slice(0, 4);
    const list = ready ? matches : properties.filter((p) => p.id !== excludeId && p.featured).slice(0, 4);
    if (!ready || error || list.length === 0) return null;
    return <section className="section-shell mt-22">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="flex items-center gap-2 text-sm font-medium text-primary"><Sparkles size={16}/>Curated for you</p><h2 className="mt-2 text-3xl font-bold md:text-4xl">{title || (data.recent.length || data.saved.length ? "Homes you might love" : "Thoughtfully selected for you")}</h2><p className="mt-2 text-sm text-muted-foreground">Explore similar homes based on your interests.</p></div><Link href="/properties" className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">Explore all homes<ArrowRight size={16}/></Link></div>
    <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{list.map((p) => <PropertyCard key={p.id} p={p}/>)}</div>
  </section>;
}
