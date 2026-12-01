"use client";
import Link from "next/link";
import { FileText, ArrowRight, Mail } from "lucide-react";
import { getProperty, money } from "@/lib/properties";
import { useHouseNest } from "@/lib/store";
export default function OrdersPage() {
    const { data, ready, properties } = useHouseNest();
    return <section className="section-shell pt-12"><p className="text-sm font-medium text-primary">Your journey</p><h1 className="page-title mt-2">My property enquiries</h1><p className="mt-3 text-sm text-muted-foreground">Your rental and purchase enquiries are saved by HouseNest. This browser keeps your submission references; the team will contact you with updates.</p>
        {!ready ? <p className="mt-10 text-sm text-muted-foreground">Loading enquiries…</p> : data.offers.length === 0 ? <div className="card-panel mt-10 flex flex-col items-center px-5 py-16 text-center"><FileText size={34} className="text-primary"/><h2 className="mt-4 text-xl font-bold">No property enquiries yet</h2><p className="mt-2 text-sm text-muted-foreground">Explore a home you&apos;re interested in renting or buying.</p><Link href="/properties" className="btn-primary mt-6">Find a home<ArrowRight size={16}/></Link></div> : <div className="mt-9 space-y-4">{data.offers.map((record) => {
            const p = getProperty(record.propertyId, properties);
            const rental = record.kind === "rental";
            const email = p?.agent.email || record.agentEmail;
            return <article key={record.reference} className="card-panel flex flex-wrap items-center justify-between gap-5 p-6"><div><span className="text-xs font-bold text-muted-foreground">{record.reference} · {new Date(record.createdAt).toLocaleDateString("en-GB")}</span><h2 className="mt-2 text-lg font-bold">{p?.title || record.propertyTitle || "Property no longer listed"}</h2><p className="mt-1 text-sm text-muted-foreground">{rental ? `Rental · ${money(record.monthlyRent)}/mo` : `Purchase offer: ${money(record.offerAmount)}`} · <span className="text-primary">Submitted</span></p></div><div className="flex flex-wrap gap-2"><Link href={`/checkout/success?ref=${encodeURIComponent(record.reference)}`} className="btn-secondary text-xs">View details<ArrowRight size={15}/></Link>{email && <a className="btn-secondary text-xs" href={`mailto:${email}?subject=${encodeURIComponent(`Enquiry ${record.reference}`)}`}><Mail size={15}/>Email agent</a>}</div></article>;
        })}</div>}
    </section>;
}
