"use client";

import { useHouseNest } from "@/lib/store";

export function CatalogError({ className = "" }) {
    const { error, retryLoad } = useHouseNest();
    return <div className={`card-panel p-6 ${className}`}>
        <p role="alert" className="text-sm text-muted-foreground">{error || "We couldn't load homes. Please try again."}</p>
        <button type="button" onClick={retryLoad} className="btn-secondary mt-4">Try again</button>
    </div>;
}
