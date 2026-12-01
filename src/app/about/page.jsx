import Link from "next/link";
import Image from "next/image";
import { ArrowRight, HeartHandshake, SearchCheck, Sparkles } from "lucide-react";
export const metadata = { title: "About us", description: "HouseNest helps people find houses for sale and rent, and connect with people looking to list a property." };
export default function AboutPage() {
    return <><section className="section-shell grid items-center gap-10 pt-14 md:grid-cols-2"><div><span className="text-sm font-medium text-primary">Welcome to HouseNest</span><h1 className="page-title mt-3">Find a home or list your property.</h1><p className="mt-5 text-base leading-8 text-muted-foreground">HouseNest is a property platform for browsing houses for sale and rent, and helping property owners connect with people searching for a home.</p><p className="mt-4 text-base leading-8 text-muted-foreground">Compare properties, save the ones you like, contact agents, or get started with listing a property of your own.</p><Link href="/properties" className="btn-primary mt-7">Browse homes for sale and rent<ArrowRight size={17}/></Link></div><div className="relative aspect-[5/4] overflow-hidden rounded-lg"><Image src="/images/p3.jpg" alt="Welcoming family home" fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover"/></div></section><section className="section-shell mt-22 grid gap-5 md:grid-cols-3">{[
            { icon: SearchCheck, t: "Find houses to buy or rent", d: "Filter homes by location, price and the property details that matter to you." },
            { icon: Sparkles, t: "Compare your options", d: "Save favourites and compare properties side by side before making a decision." },
            { icon: HeartHandshake, t: "List and connect", d: "Share a property for sale or rent and connect with interested home seekers." },
        ].map(({ icon: Icon, t, d }) => <div key={t} className="card-panel p-7"><Icon size={25} className="text-primary"/><h2 className="mt-5 text-lg font-bold">{t}</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">{d}</p></div>)}</section></>;
}
