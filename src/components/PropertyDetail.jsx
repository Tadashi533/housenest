"use client";
import { ToastForm } from "@/components/ToastForm";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Bath, BedDouble, CalendarDays, Check, ChevronLeft, ChevronRight, Copy, Heart, Mail, MapPin, Maximize2, Phone, Share2, ShoppingBag, GitCompareArrows } from "lucide-react";
import { formatPrice, money, monthlyMortgage } from "@/lib/properties";
import { useHouseNest } from "@/lib/store";
import { useEnquirySubmission } from "@/lib/use-enquiry-submission";
import { localDate } from "@/lib/dates";
import { Recommendations } from "@/components/Recommendations";
export function PropertyDetail({ property: p }) {
    const [photo, setPhoto] = useState(0);
    const [deposit, setDeposit] = useState(20);
    const [rate, setRate] = useState(4.5);
    const [years, setYears] = useState(25);
    const { data, ready, toggleSaved, toggleCart, toggleCompare, visit } = useHouseNest();
    useEffect(() => {
        if (ready)
            visit(p.id);
    }, [p.id, ready, visit]);
    const saved = data.saved.includes(p.id);
    const inCart = data.cart.includes(p.id);
    const compared = data.compare.includes(p.id);
    const payment = monthlyMortgage(p.price, deposit, rate, years);
    const selectedPhoto = p.images[photo] || p.images[0];
    const changePhoto = (direction) => setPhoto((current) => (current + direction + p.images.length) % p.images.length);
    const share = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            toast.success("Property link copied");
        }
        catch {
            toast.info("Copy the address from your browser to share this property.");
        }
    };
    return <>
    <section className="section-shell pt-7"><div className="flex flex-wrap items-center justify-between gap-3"><Link href={`/properties?type=${p.type}`} className="flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-primary"><ArrowLeft size={16}/>Back to properties</Link><button onClick={share} className="flex items-center gap-2 text-sm font-normal text-muted-foreground hover:text-primary"><Share2 size={16}/>Share property</button></div>
      <header className="mt-8 flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0"><span className="rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-accent-foreground">{p.type === "sale" ? "For sale" : "For rent"} · {p.kind}</span><h1 className="page-title mt-4">{p.title}</h1><p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><MapPin size={17} className="shrink-0"/>{p.address}</p></div>
        <div><p className="text-xs text-muted-foreground">{p.type === "sale" ? "Asking price" : "Monthly rent"}</p><p className="mt-2 text-3xl font-bold text-primary sm:text-4xl">{formatPrice(p)}</p></div>
      </header>
      <section aria-label="Property photos" className="mt-7 grid gap-3 md:grid-cols-[minmax(0,1fr)_160px]">
        <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-secondary sm:aspect-[16/9]">
          <Image key={selectedPhoto} src={selectedPhoto} alt={`${p.title} - photo ${photo + 1}`} fill priority sizes="(max-width: 767px) 100vw, 70vw" className="object-cover"/>
          {p.images.length > 1 && <><button type="button" onClick={() => changePhoto(-1)} aria-label="Previous property photo" className="glass absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full hover:bg-white"><ChevronLeft size={22}/></button><button type="button" onClick={() => changePhoto(1)} aria-label="Next property photo" className="glass absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full hover:bg-white"><ChevronRight size={22}/></button></>}
          <span aria-live="polite" aria-atomic="true" className="glass absolute bottom-4 right-4 rounded-full px-4 py-2 text-xs font-semibold">Photo {photo + 1} of {p.images.length}</span>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-1 md:flex-col">{p.images.map((src, i) => <button type="button" key={src} onClick={() => setPhoto(i)} aria-label={`View photo ${i + 1}`} aria-pressed={photo === i} className={`relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-lg border-[3px] md:w-full ${photo === i ? "border-primary" : "border-transparent opacity-80 hover:opacity-100"}`}><Image src={src} alt={`${p.title} thumbnail ${i + 1}`} fill sizes="160px" className="object-cover"/></button>)}</div>
      </section>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6"><nav aria-label="Property sections" className="flex flex-wrap gap-5 text-sm font-semibold"><a href="#overview" className="hover:text-primary">Overview</a><a href="#features" className="hover:text-primary">Features</a><a href="#viewing" className="text-primary hover:underline">Request a viewing</a></nav><div className="flex gap-2"><button className="btn-secondary !px-3.5 !py-2.5 text-xs" type="button" onClick={() => toggleSaved(p.id)} aria-pressed={saved}><Heart size={16} className={saved ? "fill-red-500 text-red-500" : ""}/>{saved ? "Saved" : "Save property"}</button><button className="btn-secondary !px-3.5 !py-2.5 text-xs" type="button" onClick={() => toggleCompare(p.id)} aria-pressed={compared}><GitCompareArrows size={16}/>{compared ? "Comparing" : "Compare"}</button></div></div>
      <div className="mt-2 grid items-start gap-9 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]"><div className="min-w-0">
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">{[
            { icon: BedDouble, label: `${p.beds} bedrooms` }, { icon: Bath, label: `${p.baths} bathrooms` }, { icon: Maximize2, label: `${p.area} m²` }, { icon: CalendarDays, label: `Built ${p.year}` },
        ].map(({ icon: Icon, label }) => <div key={label} className="card-panel p-4"><Icon className="text-primary" size={21}/><p className="mt-3 text-xs font-bold sm:text-sm">{label}</p></div>)}</div>
        <h2 id="overview" className="mt-10 scroll-mt-26 text-2xl font-bold">About this property</h2><p className="mt-4 max-w-3xl text-sm leading-8 text-muted-foreground sm:text-base">{p.description}</p>
        <dl className="mt-6 grid grid-cols-2 gap-x-5 gap-y-5 rounded-xl border border-border bg-card p-5 text-sm sm:grid-cols-3">{[{ label: "Property type", value: p.kind }, { label: "Listing", value: p.type === "sale" ? "For sale" : "For rent" }, { label: "Location", value: p.city }, { label: "Floor area", value: `${p.area} m²` }, { label: "Year built", value: p.year }, { label: "Property reference", value: p.id }].map(({ label, value }) => <div key={label} className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1.5 break-words font-semibold">{value}</dd></div>)}</dl>
        <h2 id="features" className="mt-10 scroll-mt-26 text-2xl font-bold">Property features</h2><ul className="mt-5 grid gap-3 sm:grid-cols-2">{p.features.map((f) => <li key={f} className="flex items-center gap-3 text-sm"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-primary"><Check size={15}/></span>{f}</li>)}</ul>
        {p.type === "sale" && <section className="card-panel mt-10 p-6 sm:p-8"><div><h2 className="text-2xl font-bold">Mortgage estimate</h2><p className="mt-2 text-sm text-muted-foreground">Adjust the figures to explore a possible monthly repayment. This is illustrative, not a loan quote.</p></div><div className="mt-6 grid gap-6 sm:grid-cols-3"><Range label="Deposit" value={deposit} suffix="%" min={5} max={70} step={5} onChange={setDeposit}/><Range label="Interest" value={rate} suffix="%" min={1} max={12} step={0.25} onChange={setRate}/><Range label="Loan term" value={years} suffix=" years" min={5} max={40} step={5} onChange={setYears}/></div><div className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-accent p-5"><div><p className="text-xs font-semibold text-accent-foreground">Estimated monthly payment</p><p className="mt-1 text-2xl font-bold text-primary">{money(payment)} <span className="text-sm font-medium">/mo</span></p></div><div className="text-right text-xs text-accent-foreground"><p>Deposit: {money(p.price * deposit / 100)}</p><p className="mt-1">Loan: {money(p.price * (1 - deposit / 100))}</p></div></div></section>}
        <div className="mt-10 rounded-lg border border-border bg-secondary/60 p-6"><h2 className="text-lg font-bold">Interested in this neighbourhood?</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">Ask the property agent about schools, transport, services and viewing availability. Location details should be independently verified.</p><a href={`mailto:${p.agent.email}?subject=${encodeURIComponent(`Question about ${p.title}`)}`} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">Ask a question <ArrowRight size={16}/></a></div>
      </div><aside className="min-w-0 mt-8 lg:sticky lg:top-26"><div className="card-panel p-6"><span className="text-xs font-bold text-primary">Your next step</span><h2 className="mt-2 text-xl font-bold">Speak with the property expert</h2><p className="mt-2 text-sm text-muted-foreground">{p.agent.name}</p><div className="mt-5 flex flex-col gap-2 text-sm">{p.agent.phone && <a href={`tel:${p.agent.phone}`} className="flex items-center gap-2 hover:text-primary"><Phone size={16} className="shrink-0"/>{p.agent.phone}</a>}<a href={`mailto:${p.agent.email}`} className="flex min-w-0 items-center gap-2 hover:text-primary"><Mail size={16} className="shrink-0"/><span className="break-all">{p.agent.email}</span></a></div>
        {p.type === "sale" ? <><button type="button" onClick={() => toggleCart(p.id)} className={`mt-6 w-full ${inCart ? "btn-secondary" : "btn-primary"}`}><ShoppingBag size={17}/>{inCart ? "Remove from basket" : "Add to purchase basket"}</button><Link href={`/checkout?property=${p.id}`} className="btn-secondary mt-2 w-full"><Copy size={17}/>Start purchase enquiry</Link></> : <Link href={`/checkout?property=${p.id}`} className="btn-primary mt-6 w-full"><ArrowRight size={17}/>Start rental enquiry</Link>}
        <div id="viewing" className="mt-6 scroll-mt-26 border-t border-border pt-6"><h3 className="text-base font-bold">Request a viewing</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">Choose a preferred date. An agent must confirm your appointment.</p><ViewingForm p={p}/></div></div></aside></div>
    </section>
    <Recommendations excludeId={p.id} title="Similar homes worth exploring"/>
  </>;
}
function Range({ label, value, suffix, min, max, step, onChange }) { return <label className="block"><span className="flex justify-between text-xs font-semibold"><span className="text-muted-foreground">{label}</span><span>{value}{suffix}</span></span><input type="range" value={value} min={min} max={max} step={step} onChange={(e) => onChange(Number(e.target.value))} className="mt-3 w-full accent-[#168467]"/></label>; }
function ViewingForm({ p }) {
    const { sending, submitEnquiry } = useEnquirySubmission();
    async function submit(e) {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        const payload = { kind: "viewing", name: String(f.get("name") || ""), email: String(f.get("email") || ""), phone: String(f.get("phone") || ""), preferredDate: String(f.get("date") || ""), propertyId: p.id, subject: `Viewing request: ${p.title}`, message: String(f.get("message") || "Please contact me to confirm the viewing date.") };
        const sent = await submitEnquiry(payload);
        if (!sent) return;
        if (sent.ok) {
            toast.success("Viewing request received", { description: `An agent can now review your request. Reference: ${sent.reference}` });
            form.reset();
        }
        else {
            toast.error(sent.error);
        }
    }
    return <ToastForm onSubmit={submit} className="mt-4 space-y-4">
      <label className="block"><span className="field-label">Full name</span><input className="field" name="name" placeholder="Your full name" autoComplete="name" minLength={2} maxLength={120} required/></label>
      <label className="block"><span className="field-label">Email address</span><input className="field" name="email" placeholder="name@example.com" type="email" autoComplete="email" maxLength={160} required/></label>
      <label className="block"><span className="field-label">Phone number (optional)</span><input className="field" name="phone" placeholder="Your phone number" type="tel" autoComplete="tel" maxLength={45}/></label>
      <label className="block"><span className="field-label">Preferred viewing date</span><input className="field" type="date" name="date" min={localDate()} required/></label>
      <label className="block"><span className="field-label">Message</span><textarea className="field min-h-25" name="message" maxLength={3000} defaultValue={`I'm interested in arranging a viewing of ${p.title}.`}/></label>
      <button type="submit" className="btn-primary w-full" disabled={sending}>{sending ? "Preparing request…" : "Request viewing"}<ArrowRight size={16}/></button>
      <p className="text-xs leading-5 text-muted-foreground">Your details will be used to respond to this property enquiry.</p>
    </ToastForm>;
}
