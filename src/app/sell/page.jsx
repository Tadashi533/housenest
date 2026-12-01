import { Camera, ChartNoAxesCombined, Handshake } from "lucide-react";
import { EnquiryForm } from "@/components/EnquiryForm";
export const metadata = { title: "Sell or let your property", description: "Start the process of selling or renting out your home with a free valuation request." };
export default function SellPage() {
    return <section className="section-shell grid gap-10 pt-14 lg:grid-cols-[.85fr_1.15fr]"><div><p className="text-sm font-medium text-primary">Sell with HouseNest</p><h1 className="page-title mt-3">Your home deserves the right spotlight.</h1><p className="mt-5 max-w-lg text-base leading-8 text-muted-foreground">Start with a valuation enquiry and find the right next step for your home. We&apos;ll help you understand the sales journey.</p><div className="mt-9 space-y-5">{[
            { icon: ChartNoAxesCombined, t: "A clearer plan", d: "Understand the market and what makes your property stand out." },
            { icon: Camera, t: "Present it beautifully", d: "Showcase your property with quality photos and meaningful details." },
            { icon: Handshake, t: "Confident next steps", d: "Arrange viewings and discuss offers with a local property professional." },
        ].map(({ icon: Icon, t, d }) => <div key={t} className="flex gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-accent text-primary"><Icon size={21}/></span><div><h2 className="text-base font-bold">{t}</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">{d}</p></div></div>)}</div></div><EnquiryForm kind="valuation"/></section>;
}
