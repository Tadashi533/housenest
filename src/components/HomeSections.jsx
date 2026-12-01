"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Building2, Check, ChevronDown, GitCompareArrows, Heart, KeyRound, MapPin, Search } from "lucide-react";
import { useHouseNest } from "@/lib/store";
export function HomeFeatures() {
    const { properties } = useHouseNest();
    return <section className="section-shell mt-20 sm:mt-24" aria-labelledby="home-features-title">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-sm text-primary">Made for your next move</p><h2 id="home-features-title" className="mt-2 text-3xl md:text-4xl">A place for every possibility.</h2></div>
      <p className="max-w-sm text-sm leading-6 text-muted-foreground">From the first search to your next set of keys, make each step feel a little easier.</p>
    </div>
    <div className="grid gap-5 md:grid-cols-3">
      <article className="home-feature-card feature-find">
        <div className="feature-art" aria-hidden="true">
          <div className="feature-orbit"/><Building2 className="feature-building" size={74} strokeWidth={1.1}/>
          <div className="feature-search-chip"><Search size={15}/><span>A space that feels like you</span><MapPin size={15}/></div>
          <span className="feature-art-label">Your search starts here</span>
        </div>
        <div className="flex flex-1 flex-col p-6 lg:p-7"><span className="feature-step">01 / Discover</span><h3 className="mt-3 text-2xl">Find your kind of home</h3><p className="mt-3 text-sm leading-7 text-muted-foreground">A city apartment or room to grow. Explore places to buy and rent, with filters for your everyday needs.</p><Link href="/properties?filters=open" className="feature-action mt-auto pt-6">Find a home <ArrowUpRight size={18}/></Link></div>
      </article>
      <article className="home-feature-card feature-compare">
        <div className="feature-art" aria-hidden="true">
          <div className="feature-orbit"/>
          <div className="feature-mini-home feature-mini-back"><Image src={properties[0]?.images[0] || "/images/hero.jpg"} alt="" width={120} height={75} className="h-[65px] w-full object-cover"/><span><Check size={12}/>On your shortlist</span></div>
          <div className="feature-mini-home feature-mini-front"><Image src={properties[2]?.images[0] || "/images/p3.jpg"} alt="" width={120} height={75} className="h-[65px] w-full object-cover"/><span><Heart size={12}/>Worth another look</span></div>
          <span className="feature-compare-icon"><GitCompareArrows size={23}/></span>
          <span className="feature-art-label">Good choices, side by side</span>
        </div>
        <div className="flex flex-1 flex-col p-6 lg:p-7"><span className="feature-step">02 / Make it yours</span><h3 className="mt-3 text-2xl">Less scrolling. More clarity.</h3><p className="mt-3 text-sm leading-7 text-muted-foreground">Save the homes that catch your eye. Compare up to three and see how the details stack up.</p><div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6"><Link href="/compare" className="feature-action">Compare homes <ArrowUpRight size={18}/></Link><Link href="/saved" className="text-xs text-muted-foreground underline underline-offset-4 hover:text-primary">My saved homes</Link></div></div>
      </article>
      <article className="home-feature-card feature-list">
        <div className="feature-art" aria-hidden="true">
          <div className="feature-orbit"/><KeyRound className="feature-building" size={74} strokeWidth={1.1}/>
          <div className="feature-search-chip"><span className="grid h-6 w-6 place-items-center rounded-full bg-white/15"><Check size={14}/></span><span>A new chapter starts here</span></div>
          <span className="feature-art-label">For your next chapter</span>
        </div>
        <div className="flex flex-1 flex-col p-6 lg:p-7"><span className="feature-step">03 / Take the next step</span><h3 className="mt-3 text-2xl">Your property. New possibilities.</h3><p className="mt-3 text-sm leading-7 text-muted-foreground">Thinking of selling or letting? Tell us about your property and request a valuation to get started.</p><Link href="/sell" className="feature-action mt-auto pt-6">Request a valuation <ArrowUpRight size={18}/></Link></div>
      </article>
    </div>
  </section>;
}
export function BrowseLocations() {
    const { properties, cities } = useHouseNest();
    const locations = cities.map((city) => ({ city, homes: properties.filter((property) => property.city === city) }))
        .sort((a, b) => b.homes.length - a.homes.length || a.city.localeCompare(b.city)).slice(0, 4);
    return <section className="section-shell mt-20 sm:mt-24" aria-labelledby="home-locations-title">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-primary">Start with a location</p><h2 id="home-locations-title" className="mt-2 text-3xl md:text-4xl">Where could life take you?</h2><p className="mt-3 text-sm text-muted-foreground">Discover the homes currently listed in each area.</p></div><Link href="/properties?filters=open" className="inline-flex items-center gap-2 text-sm text-primary hover:underline">Explore all locations <ArrowRight size={16}/></Link></div>
    <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">{locations.length === 0 && <p className="col-span-full text-sm text-muted-foreground">Locations will appear here when properties are published.</p>}{locations.map(({ city, homes }) => <Link key={city} href={`/properties?city=${encodeURIComponent(city)}`} className="group relative isolate flex min-h-52 flex-col justify-end overflow-hidden rounded-xl bg-[#1d3933] p-4 text-white sm:min-h-64 sm:p-6">
      <Image src={homes[0].images[0]} alt={`A listed home in ${city}`} fill sizes="(max-width: 1024px) 50vw, 25vw" className="-z-20 object-cover transition-transform duration-500 group-hover:scale-[1.02]"/><div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0d2623]/95 via-[#0d2623]/20 to-transparent"/>
      <span className="mb-2 flex items-center gap-1.5 text-[11px] text-white/80"><MapPin size={13}/>Explore the area</span><div className="flex items-center justify-between gap-2"><h3 className="text-xl sm:text-2xl">{city}</h3><ArrowUpRight size={20} className="shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"/></div><span className="mt-2 text-xs text-white/80">{homes.length} {homes.length === 1 ? "home" : "homes"} listed</span>
    </Link>)}</div>
  </section>;
}
const questions = [
    { question: "Can I search for both sale and rental properties?", answer: "Yes. The home search includes both. Open Advanced search or Filters on the Properties page to choose Buy, Rent or All, then narrow your search by location, budget, bedrooms and features." },
    { question: "How do saved homes work?", answer: "Use the heart on a listing to save a home, then find your favourites on Saved homes. They stay in this browser; clearing your browser data removes them." },
    { question: "How do I arrange a viewing?", answer: "Open a property and fill in Request a viewing with your preferred date and contact details. The property agent needs to confirm the appointment. Your request is saved for the team, who will contact you to confirm the details." },
    { question: "Can I list a property for sale or rent?", answer: "Start with Request a valuation and tell us whether you want to sell or let, along with your address and contact details. The property team can then discuss the next steps toward a listing." },
];
export function HomeQuestions() {
    return <section className="section-shell mt-20 grid gap-8 sm:mt-24 lg:grid-cols-[.8fr_1.2fr] lg:gap-16" aria-labelledby="home-questions-title">
    <div><p className="text-sm text-primary">A little help along the way</p><h2 id="home-questions-title" className="mt-2 max-w-sm text-3xl md:text-4xl">Your next move, with fewer questions.</h2><p className="mt-4 max-w-sm text-sm leading-7 text-muted-foreground">New to HouseNest? Here are a few useful things to know before you start.</p><Link href="/buying-guide" className="mt-6 inline-flex items-center gap-2 text-sm text-primary hover:underline"><BookOpen size={17}/>Read the home buying guide <ArrowRight size={16}/></Link></div>
    <div className="border-t border-border">{questions.map(({ question, answer }) => <details key={question} className="home-question group border-b border-border py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-sm"><span>{question}</span><ChevronDown size={18} className="shrink-0 text-primary transition-transform group-open:rotate-180"/></summary><p className="mt-4 pr-6 text-sm leading-7 text-muted-foreground">{answer}</p></details>)}</div>
  </section>;
}
