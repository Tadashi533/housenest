"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowRight, Building2, GitCompareArrows, Heart, Mail, MapPin, Menu, Phone, Search, ShoppingBag, X } from "lucide-react";
import { useHouseNest } from "@/lib/store";
const primaryLinks = [
    { href: "/", label: "Home" },
    { href: "/properties", label: "Properties" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
];
function isCurrent(pathname, href) {
    return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
function Counter({ count }) {
    return count > 0 ? <span className="absolute right-0 top-0 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">{count}</span> : null;
}
export function SiteHeader() {
    const [open, setOpen] = useState(false);
    const pathname = usePathname();
    const { data } = useHouseNest();
    const navRef = useRef(null);
    useEffect(() => { setOpen(false); }, [pathname]);
    useEffect(() => {
        const updateIndicator = () => {
            const nav = navRef.current;
            const activeLink = nav?.querySelector(".header-link-active");
            if (!nav || !activeLink)
                return;
            const navBounds = nav.getBoundingClientRect();
            const linkBounds = activeLink.getBoundingClientRect();
            nav.style.setProperty("--header-indicator-left", `${linkBounds.left - navBounds.left + 16}px`);
            nav.style.setProperty("--header-indicator-width", `${linkBounds.width - 32}px`);
            nav.dataset.indicatorReady = "true";
        };
        updateIndicator();
        window.addEventListener("resize", updateIndicator);
        return () => window.removeEventListener("resize", updateIndicator);
    }, [pathname]);
    return <header className="glass sticky top-0 z-50 border-b border-border/80" id="site-header">
    <div className="site-container flex h-[68px] items-center gap-5">
      <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Home" onClick={() => setOpen(false)}>
        <Image src="/images/housenest-mark.png" alt="" width={48} height={36} className="h-9 w-12 object-contain"/>
      </Link>
      <nav ref={navRef} aria-label="Main navigation" className="header-nav mx-auto items-center gap-1">
        {primaryLinks.map((link) => <Link key={link.href} href={link.href} aria-current={isCurrent(pathname, link.href) ? "page" : undefined} className={`header-link ${isCurrent(pathname, link.href) ? "header-link-active" : ""}`}>{link.label}</Link>)}
        <span className="header-indicator" aria-hidden="true"/>
      </nav>
      <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
        <Link href="/saved" className="nav-icon header-mobile-action relative" aria-label={`Saved properties (${data.saved.length})`} title="Saved properties"><Heart size={19}/><Counter count={data.saved.length}/></Link>
        <Link href="/compare" className="nav-icon header-mobile-action relative" aria-label={`Compare properties (${data.compare.length})`} title="Compare properties"><GitCompareArrows size={19}/><Counter count={data.compare.length}/></Link>
        <Link href="/cart" className="nav-icon header-mobile-action relative" aria-label={`Purchase basket (${data.cart.length})`} title="Purchase basket"><ShoppingBag size={19}/><Counter count={data.cart.length}/></Link>
        <Link href="/contact" className="btn-primary header-cta ml-2 !px-4 !py-2.5 text-[13px]">Enquire now <ArrowRight size={16}/></Link>
        <button type="button" aria-expanded={open} aria-controls="mobile-site-menu" aria-label={open ? "Close navigation menu" : "Open navigation menu"} className="nav-icon header-menu-button" onClick={() => setOpen((value) => !value)}>{open ? <X size={22}/> : <Menu size={22}/>}</button>
      </div>
    </div>
    {open && <nav id="mobile-site-menu" aria-label="Mobile navigation" className="border-t border-border bg-card shadow-soft min-[1100px]:hidden">
      <div className="site-container flex max-h-[75vh] flex-col gap-1 overflow-y-auto py-4">
        {primaryLinks.map((link) => <Link key={link.href} href={link.href} onClick={() => setOpen(false)} aria-current={isCurrent(pathname, link.href) ? "page" : undefined} className={`mobile-nav-link ${isCurrent(pathname, link.href) ? "text-primary" : ""}`}><span className="mobile-nav-label">{link.label}</span></Link>)}
        <div className="mt-2 border-t border-border pt-3">
          <span className="mb-2 block px-3 text-xs font-bold uppercase tracking-[.13em] text-muted-foreground">Quick access</span>
          <div className="flex items-center gap-2 px-2">
            <Link href="/properties?filters=open" onClick={() => setOpen(false)} className="nav-icon relative" aria-label="Search properties" title="Search properties"><Search size={19}/></Link>
            <Link href="/saved" onClick={() => setOpen(false)} className="nav-icon relative" aria-label={`Saved properties (${data.saved.length})`} title="Saved properties"><Heart size={19}/><Counter count={data.saved.length}/></Link>
            <Link href="/compare" onClick={() => setOpen(false)} className="nav-icon relative" aria-label={`Compare properties (${data.compare.length})`} title="Compare properties"><GitCompareArrows size={19}/><Counter count={data.compare.length}/></Link>
            <Link href="/cart" onClick={() => setOpen(false)} className="nav-icon relative" aria-label={`Purchase basket (${data.cart.length})`} title="Purchase basket"><ShoppingBag size={19}/><Counter count={data.cart.length}/></Link>
          </div>
        </div>
        <Link href="/contact" onClick={() => setOpen(false)} className="btn-primary mt-3 text-sm">Enquire now <ArrowRight size={16}/></Link>
      </div>
    </nav>}
  </header>;
}
function FooterLink({ href, children }) {
    return <Link href={href} className="block py-1.5 text-sm text-white/70 transition-colors hover:text-white focus-visible:text-white">{children}</Link>;
}
export function SiteFooter() {
    const { settings } = useHouseNest();
    return <footer className="mt-24 bg-[#172d29] text-white" aria-label="Site footer">
    <div className="site-container grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_1.1fr] lg:gap-12 lg:py-18">
      <div>
        <Link href="/" className="inline-flex items-center gap-2.5" aria-label="HouseNest home"><Image src="/images/housenest-logo-footer.png" width={208} height={124} className="h-31 w-52 object-contain object-left" alt="HouseNest Real Estate"/></Link>
        <p className="mt-5 max-w-xs text-sm leading-7 text-white/70">Find houses for sale and rent, or list your property and connect with people looking for a home.</p>
        <Link href="/properties" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#a8e6cc] hover:text-white">Explore properties <ArrowRight size={16}/></Link>
      </div>
      <div><h2 className="footer-heading">Explore</h2><FooterLink href="/">Home</FooterLink><FooterLink href="/properties">All properties</FooterLink><FooterLink href="/properties?type=sale">Homes for sale</FooterLink><FooterLink href="/properties?type=rent">Homes for rent</FooterLink><FooterLink href="/sell">Sell your property</FooterLink></div>
      <div><h2 className="footer-heading">HouseNest</h2><FooterLink href="/about">About us</FooterLink><FooterLink href="/contact">Contact us</FooterLink><FooterLink href="/buying-guide">Buying guide</FooterLink><FooterLink href="/saved">Saved properties</FooterLink><FooterLink href="/compare">Compare properties</FooterLink><FooterLink href="/orders">My enquiries</FooterLink></div>
      <div><h2 className="footer-heading">Get in touch</h2>
      {settings.site_address && <p className="mb-3 flex items-start gap-3 text-sm leading-6 text-white/70"><MapPin size={17} className="mt-1 shrink-0 text-[#a8e6cc]"/>{settings.site_address}</p>}
      {settings.site_email && <a href={`mailto:${settings.site_email}`} className="mb-3 flex items-center gap-3 text-sm text-white/70 hover:text-white"><Mail size={17} className="shrink-0 text-[#a8e6cc]"/>{settings.site_email}</a>}
      {settings.site_phone && <a href={`tel:${settings.site_phone}`} className="mb-5 flex items-center gap-3 text-sm text-white/70 hover:text-white"><Phone size={17} className="shrink-0 text-[#a8e6cc]"/>{settings.site_phone}</a>}
      {settings.site_phone_secondary && <a href={`tel:${settings.site_phone_secondary}`} className="mb-5 flex items-center gap-3 text-sm text-white/70 hover:text-white"><Phone size={17} className="shrink-0 text-[#a8e6cc]"/>{settings.site_phone_secondary}</a>}
      <Link href="/contact" className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-4 py-2.5 text-sm font-normal transition-colors hover:bg-white/10">Contact an agent <ArrowRight size={15}/></Link></div>
    </div>
    <div className="border-t border-white/15"><div className="site-container flex flex-col gap-2 py-5 text-xs leading-6 text-white/55 md:flex-row md:items-center md:justify-between"><p>© {new Date().getFullYear()} HouseNest. All rights reserved.</p></div></div>
  </footer>;
}
