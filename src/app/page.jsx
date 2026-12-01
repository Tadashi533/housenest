"use client";
import Image from "next/image";
import { CatalogError } from "@/components/CatalogError";

import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, ShieldCheck } from "lucide-react";
import { HeroSearch } from "@/components/HeroSearch";
import { PropertyCard } from "@/components/PropertyCard";
import { Recommendations } from "@/components/Recommendations";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { BrowseLocations, HomeFeatures, HomeQuestions } from "@/components/HomeSections";
import { useHouseNest } from "@/lib/store";
export default function HomePage() {
    const { properties, settings, ready, error } = useHouseNest();
    return <>
    <section><div className="home-hero relative isolate flex min-h-[calc(100svh-69px)] bg-[#1b3530] py-6 sm:py-8"><Image src="/images/hero.jpg" alt="Modern glass villa overlooking a landscaped garden" fill sizes="100vw" priority className="-z-20 object-cover"/><div className="hero-overlay absolute inset-0 -z-10"/>
      <div className="home-hero-content site-container flex min-w-0 flex-col justify-center text-white"><span className="hero-eyebrow mb-3 text-xs font-semibold sm:mb-5">{settings.site_tagline || "Find or list a home with HouseNest"}</span><h1 className="hero-title fade-up max-w-3xl text-[clamp(2.5rem,6vw,4.75rem)] leading-[1.12] font-bold">Find a home.<br /><span className="text-[#b4ead7]">List yours.</span></h1><p className="hero-description fade-up mt-4 max-w-xl text-sm leading-6 text-white/90 sm:mt-6 sm:text-base sm:leading-8 md:text-lg">Browse houses for sale and rent, or list your property to connect with people looking for a place to call home.</p><HeroSearch /><div className="hero-highlights mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/90 sm:mt-7 sm:text-sm"><span className="inline-flex items-center gap-2"><BadgeCheck size={18} className="text-[#aff0d2]"/>Homes for sale and rent</span><span className="hidden text-white/60 sm:inline">·</span><span className="inline-flex items-center gap-2"><ShieldCheck size={18} className="text-[#aff0d2]"/>A simpler way to connect</span></div></div>
    </div></section>

    <section className="section-shell mt-20"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-medium text-primary">Our collection</p><h2 className="mt-2 text-3xl font-bold md:text-4xl">Featured properties</h2><p className="mt-2 text-sm text-muted-foreground">Explore places that stand out from the rest.</p></div><Link href="/properties" className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">View all properties <ArrowRight size={16}/></Link></div><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{error ? <CatalogError className="col-span-full"/> : !ready ? <p className="col-span-full text-sm text-muted-foreground">Loading homes…</p> : properties.filter((p) => p.featured).length === 0 ? <p className="col-span-full text-sm text-muted-foreground">There are no featured homes yet.</p> : properties.filter((p) => p.featured).map((p) => <PropertyCard key={p.id} p={p}/>)}</div></section>
    <HomeFeatures />
    <BrowseLocations />
    <Recommendations />
    <section className="section-shell mt-22"><div className="grid items-center gap-7 overflow-hidden rounded-lg bg-[#356456] p-8 text-white sm:p-12 md:grid-cols-[1.3fr_.7fr]"><div><span className="text-sm font-bold text-[#a3e1cb]">Have a house to sell or rent?</span><h2 className="mt-3 max-w-lg text-3xl font-bold md:text-4xl">Find the right people for your property.</h2><p className="mt-4 max-w-xl text-sm leading-7 text-white/70">Start with a valuation enquiry and get help taking the next step toward listing your property.</p><Link href="/sell" className="mt-7 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-normal text-[#1d3933] hover:bg-[#e9f6ef]">List your property<ArrowRight size={17}/></Link></div><div className="hidden justify-center md:flex"><div className="grid h-48 w-48 place-items-center rounded-full border-2 border-white/25 bg-white/10"><Building2 size={94} strokeWidth={1.1} className="text-[#a3e1cb]"/></div></div></div></section>
    <RecentlyViewed />
    <HomeQuestions />
  </>;
}
