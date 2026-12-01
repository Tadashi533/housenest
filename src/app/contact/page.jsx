"use client";
import { MapPin, Mail, Phone, MessagesSquare } from "lucide-react";
import { EnquiryForm } from "@/components/EnquiryForm";
import { useHouseNest } from "@/lib/store";
export default function ContactPage() {
    const { settings } = useHouseNest();
    return <section className="section-shell grid gap-10 pt-14 lg:grid-cols-[.85fr_1.15fr]"><div><span className="text-sm font-medium text-primary">Here to help</span><h1 className="page-title mt-3">Let&apos;s talk about your next move.</h1><p className="mt-5 max-w-lg text-base leading-8 text-muted-foreground">Whether you&apos;re buying your first home, finding a new rental or selling a property, reach out and start the conversation.</p><div className="mt-9 space-y-5">{[
            ...(settings.site_phone ? [{ icon: Phone, title: "Call us", text: settings.site_phone, href: `tel:${settings.site_phone}` }] : []),
            ...(settings.site_phone_secondary ? [{ icon: Phone, title: "Second phone", text: settings.site_phone_secondary, href: `tel:${settings.site_phone_secondary}` }] : []),
            ...(settings.site_email ? [{ icon: Mail, title: "Email us", text: settings.site_email, href: `mailto:${settings.site_email}` }] : []),
            ...(settings.site_address ? [{ icon: MapPin, title: "Visit us", text: settings.site_address }] : []),
        ].map(({ icon: Icon, title, text, href }) => <div key={title} className="flex items-center gap-4"><span className="grid h-12 w-12 place-items-center rounded-lg bg-accent text-primary"><Icon size={20}/></span><div><p className="text-sm font-bold">{title}</p>{href ? <a href={href} className="text-sm text-muted-foreground hover:text-primary">{text}</a> : <p className="text-sm text-muted-foreground">{text}</p>}</div></div>)}</div><div className="mt-9 rounded-lg bg-secondary p-6 text-sm leading-7 text-muted-foreground"><MessagesSquare size={21} className="mb-3 text-primary"/><strong className="block text-foreground">A personal approach</strong>Share your needs and a property expert can help you plan your next step. Our team will review your enquiry and get back to you.</div></div><EnquiryForm kind="contact"/></section>;
}
