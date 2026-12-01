"use client";
import { History } from "lucide-react";
import { PropertyCard } from "@/components/PropertyCard";
import { getProperty } from "@/lib/properties";
import { useHouseNest } from "@/lib/store";
export function RecentlyViewed() {
    const { data, ready, properties } = useHouseNest();
    const homes = data.recent.map((id) => getProperty(id, properties)).filter((property) => property !== undefined).slice(0, 4);
    if (!ready || !homes.length)
        return null;
    return <section className="section-shell mt-20 sm:mt-24" aria-labelledby="recently-viewed-title"><p className="flex items-center gap-2 text-sm text-primary"><History size={16}/>Pick up where you left off</p><h2 id="recently-viewed-title" className="mt-2 text-3xl md:text-4xl">Worth another look.</h2><p className="mt-3 text-sm text-muted-foreground">The homes you recently explored, all in one place.</p><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{homes.map((property) => <PropertyCard key={property.id} p={property}/>)}</div></section>;
}
