"use client";
import { CatalogError } from "@/components/CatalogError";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useHouseNest } from "@/lib/store";
import { getProperty } from "@/lib/properties";
import { PropertyDetail } from "@/components/PropertyDetail";
export default function PropertyPage() {
    const { id } = useParams();
    const { properties, ready, error } = useHouseNest();
    if (error)
        return <div className="section-shell py-16"><h1 className="page-title mb-6">We couldn&apos;t load this home</h1><CatalogError/></div>;
    if (!ready)
        return <div className="section-shell py-16 text-muted-foreground">Loading property…</div>;
    const property = getProperty(id, properties);
    if (!property)
        return <div className="section-shell py-16"><h1 className="page-title">This home isn&apos;t available</h1><p className="mt-4">It may have been removed or unpublished.</p><Link href="/properties" className="btn-primary mt-6">Explore other homes</Link></div>;
    return <PropertyDetail key={property.id} property={property}/>;
}
