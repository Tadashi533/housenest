import { Suspense } from "react";
import { SuccessPage } from "@/components/CheckoutSuccess";
export default function Page() { return <Suspense fallback={<div className="section-shell py-20">Loading your request…</div>}><SuccessPage /></Suspense>; }
