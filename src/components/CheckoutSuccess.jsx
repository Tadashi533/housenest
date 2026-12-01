"use client";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Copy, ShieldCheck, Mail, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { useHouseNest } from "@/lib/store";
import { getProperty, money } from "@/lib/properties";

export function SuccessPage() {
    const { data, ready, properties, settings } = useHouseNest();
    const params = useSearchParams();
    const record = data.offers.find((r) => r.reference === params.get("ref"));
    if (!ready) return <div className="section-shell py-18">Loading your enquiry…</div>;
    if (!record) return <div className="section-shell py-18"><h1 className="page-title">Enquiry details unavailable</h1><p className="mt-4 text-muted-foreground">This browser has no saved details for this reference. Contact the team if you have already submitted an enquiry.</p>{/^HN-[A-F0-9]{10}$/.test(params.get("ref") || "") && <p className="mt-4 font-bold">Reference: {params.get("ref")}</p>}<Link href="/orders" className="btn-primary mt-6">View my enquiries</Link><Link href="/contact" className="btn-secondary mt-6 ml-3">Contact the team</Link></div>;
    const p = getProperty(record.propertyId, properties);
    const rental = record.kind === "rental";
    const title = p?.title || record.propertyTitle || "Property no longer listed";
    const email = p?.agent.email || record.agentEmail || settings.site_email;
    const phone = String(p?.agent.phone || settings.site_phone || "").replace(/\D/g, "");
    const whatsapp = /^[1-9][0-9]{7,14}$/.test(phone) ? `https://wa.me/${phone}?text=${encodeURIComponent(`Hello, I would like to discuss my ${rental ? "rental" : "purchase"} enquiry ${record.reference} for ${title}.`)}` : null;
    async function copyReference() {
        try { await navigator.clipboard.writeText(record.reference); toast.success("Reference copied"); }
        catch { toast.error("Please select and copy the reference shown below."); }
    }
    return <section className="section-shell mx-auto max-w-3xl pt-14"><div className="card-panel px-6 py-12 text-center sm:px-12">
        <div className="mx-auto grid h-18 w-18 place-items-center rounded-full bg-accent text-primary"><CheckCircle2 size={35}/></div>
        <p className="mt-6 text-sm font-medium text-primary">{rental ? "Rental" : "Purchase"} enquiry received</p><h1 className="mt-2 text-3xl font-bold sm:text-4xl">Your enquiry was received</h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted-foreground">{rental ? "Your rental enquiry has been saved for the property team. An agent will confirm availability, discuss your move-in date and explain the tenancy requirements." : "Your purchase enquiry has been saved for the property team. An agent will verify availability, discuss your offer and explain the purchase process."}</p>
        <div className="mt-8 rounded-lg bg-secondary p-5 text-left sm:p-6"><span className="text-xs font-semibold text-muted-foreground">Reference</span><div className="mt-1 flex flex-wrap items-center gap-2"><strong className="text-lg">{record.reference}</strong><button title="Copy reference" aria-label="Copy reference" onClick={copyReference} className="rounded-lg p-2 hover:bg-white"><Copy size={15}/></button></div>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2"><Detail label="Property" value={title}/>
                {rental ? <><Detail label="Monthly rent at submission" value={`${money(record.monthlyRent)}/mo`}/><Detail label="Preferred move-in" value={record.preferredDate}/><Detail label="Tenancy" value={`${record.tenancyMonths} months · ${record.occupants} occupant(s)`}/></> : <><Detail label="Proposed price" value={money(record.offerAmount)}/><Detail label="Financing" value={record.funding}/></>}
                <Detail label="Submission" value="Received by HouseNest"/>
            </div>
        </div>
        <div className="mt-7 flex flex-wrap justify-center gap-3"><Link href="/orders" className="btn-primary">View my enquiries<ArrowRight size={17}/></Link>{email && <a className="btn-secondary" href={`mailto:${email}?subject=${encodeURIComponent(`Enquiry ${record.reference}`)}`}><Mail size={16}/>Email agent</a>}{whatsapp && <a className="btn-secondary" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={16}/>Discuss on WhatsApp</a>}</div>
        <p className="mt-7 flex items-center justify-center gap-2 text-xs leading-6 text-muted-foreground"><ShieldCheck size={16}/>{rental ? "No payment has been collected and no tenancy has been agreed." : "No payment has been collected and no property purchase has been completed."}</p>
    </div></section>;
}
function Detail({ label, value }) { return <div><span className="text-muted-foreground">{label}</span><p className="mt-1 font-bold capitalize">{value}</p></div>; }
