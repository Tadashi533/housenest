"use client";
import { CatalogError } from "@/components/CatalogError";
import { ToastForm } from "@/components/ToastForm";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BadgeCheck, CreditCard, FileCheck2, LockKeyhole, ShieldCheck } from "lucide-react";
import { getProperty, formatPrice, money } from "@/lib/properties";
import { useHouseNest } from "@/lib/store";
import { enquiryAttempt, trySendEnquiry } from "@/lib/enquiries";
import { localDate } from "@/lib/dates";

export function Checkout() {
    const search = useSearchParams();
    const router = useRouter();
    const { properties, ready, error, createOffer } = useHouseNest();
    const p = getProperty(search.get("property") || "", properties);
    const rental = p?.type === "rent";
    const [funding, setFunding] = useState("mortgage");
    const [offer, setOffer] = useState("");
    const [loading, setLoading] = useState(false);
    const submitting = useRef(false);
    const attempt = useRef(null);
    useEffect(() => {
        setOffer(p ? String(p.price) : "");
        attempt.current = null;
    }, [p]);

    if (error) return <section className="section-shell py-16"><h1 className="page-title">We couldn&apos;t load this home</h1><CatalogError className="mt-6"/></section>;
    if (!ready) return <div className="section-shell py-16 text-muted-foreground">Loading property details…</div>;
    if (!p) return <section className="section-shell pt-16"><h1 className="page-title">Choose an available home</h1><p className="mt-4 text-muted-foreground">Select a home to start a rental or purchase enquiry. This listing may have been removed.</p><Link href="/properties" className="btn-primary mt-6">Explore homes<ArrowRight size={17}/></Link></section>;

    async function submit(e) {
        e.preventDefault();
        if (submitting.current) return;
        const fd = new FormData(e.currentTarget);
        const amount = Number(offer);
        if (!rental && (!Number.isFinite(amount) || amount <= 0 || amount > 1000000000000)) {
            toast.error("Enter a valid proposed purchase price.");
            return;
        }
        const kind = rental ? "rental" : "purchase";
        const preferredDate = String(fd.get("moveIn") || "");
        const tenancyMonths = Number(fd.get("tenancyMonths"));
        const occupants = Number(fd.get("occupants"));
        const payload = {
            kind, propertyId: p.id,
            name: String(fd.get("name") || "").trim(), email: String(fd.get("email") || "").trim(), phone: String(fd.get("phone") || "").trim(),
            subject: `${rental ? "Rental" : "Purchase"} enquiry: ${p.title}`.slice(0, 180),
            ...(rental ? { preferredDate, tenancyMonths, occupants } : { offerAmount: amount, funding }),
            message: [rental ? `Advertised monthly rent: ${money(p.price)}\nPreferred move-in: ${preferredDate}\nTenancy: ${tenancyMonths} months\nOccupants: ${occupants}` : `Proposed price: ${money(amount)}\nPayment method: ${funding}`,
                `Preferred contact: ${fd.get("contact") || "Email"}`, `Comments: ${fd.get("notes") || "None"}`].join("\n"),
        };
        // Retry unchanged details with the same key after a lost response.
        attempt.current = enquiryAttempt(payload, attempt.current);
        submitting.current = true;
        setLoading(true);
        const result = await trySendEnquiry({ ...payload, requestId: attempt.current.requestId });
        if (!result.ok) {
            toast.error(result.error);
            submitting.current = false;
            setLoading(false);
            return;
        }
        createOffer({
            reference: result.reference, propertyId: p.id, kind, propertyTitle: p.title, propertyAddress: p.address, agentEmail: p.agent.email,
            ...(rental ? { monthlyRent: p.price, preferredDate, tenancyMonths, occupants } : { offerAmount: amount, funding }),
            ...result.details,
            status: "received", createdAt: new Date().toISOString(),
        });
        router.push(`/checkout/success?ref=${encodeURIComponent(result.reference)}`);
    }

    return <section className="section-shell pt-10">
        <Link href={`/properties/${p.id}`} className="flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-primary"><ArrowLeft size={16}/>Back to property</Link>
        <div className="mt-6"><p className="text-sm font-medium text-primary">{rental ? "Rental" : "Purchase"} enquiry</p><h1 className="page-title mt-2">{rental ? "Enquire about renting this home" : "Start your home purchase"}</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">{rental ? "Tell the agent when you would like to move in and who will live with you. The team will confirm availability and tenancy terms." : "Provide your details and proposed price. The property team will review your enquiry and contact you about the next steps."}</p></div>
        <div className="mt-9 grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_350px]">
            <ToastForm key={p.id} onSubmit={submit} className="card-panel space-y-8 p-6 sm:p-8">
                <section><h2 className="flex items-center gap-2 text-xl font-bold"><BadgeCheck className="text-primary" size={21}/>Your contact details</h2><div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <Field name="name" label="Full name" placeholder="Your full name" autoComplete="name" minLength={2} maxLength={120} required/>
                    <Field name="email" label="Email address" placeholder="name@example.com" type="email" autoComplete="email" maxLength={160} required/>
                    <Field name="phone" label="Phone number" placeholder="Your contact number" autoComplete="tel" type="tel" minLength={7} maxLength={45} required/>
                    <label><span className="field-label">Preferred contact method</span><select name="contact" className="field"><option>Email</option><option>Phone</option><option>Either</option></select></label>
                </div></section>
                <section className="border-t border-border pt-7"><h2 className="flex items-center gap-2 text-xl font-bold"><CreditCard className="text-primary" size={21}/>{rental ? "Rental preferences" : "Purchase preferences"}</h2>
                    {rental ? <div className="mt-5 grid gap-4 sm:grid-cols-2">
                        <Field name="moveIn" label="Preferred move-in date" type="date" min={localDate()} required/>
                        <Field name="tenancyMonths" label="Tenancy length (months)" type="number" min="1" max="120" step="1" defaultValue="12" required/>
                        <Field name="occupants" label="Number of occupants" type="number" min="1" max="20" step="1" defaultValue="1" required/>
                    </div> : <>
                        <label className="mt-5 block"><span className="field-label">Proposed offer (MWK)</span><input name="offerAmount" value={offer} onChange={(e) => setOffer(e.target.value)} className="field" required type="number" min="1" max="1000000000000" step="0.01"/></label>
                        <div className="mt-5"><span className="field-label">How would you plan to purchase?</span><div className="mt-2 grid gap-3 sm:grid-cols-2">{["mortgage", "cash"].map((m) => <label key={m} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 text-sm font-semibold ${funding === m ? "border-primary bg-accent" : "border-border bg-white"}`}><input type="radio" name="funding" value={m} checked={funding === m} onChange={() => setFunding(m)} className="accent-[#168467]"/>{m === "cash" ? "Cash purchase" : "Mortgage / financing"}</label>)}</div></div>
                    </>}
                    <label className="mt-5 block"><span className="field-label">Anything you want the agent to know? (optional)</span><textarea name="notes" rows={4} placeholder="Timing, questions, or special requirements" className="field" maxLength={1000}/></label>
                </section>
                <section className="border-t border-border pt-6"><label className="flex cursor-pointer items-start gap-3 text-xs leading-6 text-muted-foreground"><input name="acknowledgement" type="checkbox" required className="mt-1.5 accent-[#168467]"/><span>{rental ? "I understand this enquiry does not reserve the home or create a tenancy. The agent must confirm availability, checks and a tenancy agreement. No payment is collected." : "I understand that sending this enquiry does not reserve or purchase the property. No payment is collected, and any offer is subject to agent confirmation, due diligence and legal contracts."}</span></label><button className="btn-primary mt-5 w-full" disabled={loading}>{loading ? "Sending your enquiry…" : `Send ${rental ? "rental" : "purchase"} enquiry`}<ArrowRight size={17}/></button><p className="mt-3 flex items-center justify-center gap-2 text-center text-xs text-muted-foreground"><LockKeyhole size={13}/>No card details are collected or stored.</p></section>
            </ToastForm>
            <aside className="card-panel overflow-hidden lg:sticky lg:top-26">{p.images[0] && <div className="relative aspect-[16/10]"><Image src={p.images[0]} alt={p.title} fill sizes="350px" className="object-cover"/></div>}<div className="p-6"><span className="text-xs font-semibold text-primary">Enquiry summary</span><h2 className="mt-2 text-xl font-bold">{p.title}</h2><p className="mt-1 text-xs text-muted-foreground">{p.address}</p><div className="mt-6 flex items-center justify-between border-b border-border pb-4 text-sm"><span className="text-muted-foreground">{rental ? "Monthly rent" : "Advertised price"}</span><strong>{formatPrice(p)}</strong></div><div className="mt-4 flex items-start gap-3 rounded-lg bg-accent p-4"><ShieldCheck size={19} className="mt-0.5 shrink-0 text-primary"/><p className="text-xs leading-6 text-accent-foreground">{rental ? "The agent will confirm the rent, deposit, tenancy terms and move-in date before you sign an agreement." : "An agent must verify property availability, ownership, financing, documents and legal completion before purchase."}</p></div>{!rental && <Link className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-primary" href="/buying-guide"><FileCheck2 size={16}/>How home buying works</Link>}</div></aside>
        </div>
    </section>;
}
function Field({ label, ...props }) { return <label><span className="field-label">{label}</span><input className="field" {...props}/></label>; }
