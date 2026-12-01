import { Suspense } from "react";
import { Checkout } from "@/components/Checkout";
export const metadata = { title: "Property enquiry", description: "Enquire about renting or buying a home with HouseNest.", robots: { index: false, follow: false } };
export default function CheckoutPage() { return <Suspense fallback={<div className="section-shell py-16"><h1 className="page-title">Property enquiry</h1></div>}><Checkout /></Suspense>; }
