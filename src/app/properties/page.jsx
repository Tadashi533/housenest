import { Suspense } from "react";
import { PropertyBrowser } from "@/components/PropertyBrowser";
export const metadata = { title: "Browse homes", description: "Find property for sale and rent. Filter by city, type, budget and bedrooms." };
export default function PropertiesPage() { return <Suspense fallback={<div className="section-shell py-16"><h1 className="page-title">Explore properties</h1><p className="mt-5 text-muted-foreground">Loading properties…</p></div>}><PropertyBrowser /></Suspense>; }
