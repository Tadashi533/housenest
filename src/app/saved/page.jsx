"use client";
import Link from "next/link";
import { CatalogError } from "@/components/CatalogError";

import { Heart, ArrowRight } from "lucide-react";
import { useHouseNest } from "@/lib/store";
import { PropertyCard } from "@/components/PropertyCard";
import { Recommendations } from "@/components/Recommendations";
export default function SavedPage() {
    const { data, ready, error, properties } = useHouseNest();
    const list = properties.filter((p) => data.saved.includes(p.id));
    return <><div className="section-shell pt-12"><span className="text-sm font-medium text-primary">Your collection</span><h1 className="page-title mt-2">Saved homes</h1><p className="mt-3 text-sm text-muted-foreground">Keep your favourites together while you decide.</p>{!ready ? <div className="mt-10 text-sm text-muted-foreground">Loading your saved homes…</div> : error ? <CatalogError className="mt-9"/> : list.length ? <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map((p) => <PropertyCard key={p.id} p={p}/>)}</div> : <div className="card-panel mt-10 flex flex-col items-center px-5 py-17 text-center"><div className="grid h-16 w-16 place-items-center rounded-lg bg-accent text-primary"><Heart size={28}/></div><h2 className="mt-5 text-xl font-bold">Your saved collection is empty</h2><p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">See a home you love? Tap its heart to save it here for later.</p><Link href="/properties" className="btn-primary mt-6">Browse homes<ArrowRight size={16}/></Link></div>}</div><Recommendations title="Explore more possibilities"/></>;
}
