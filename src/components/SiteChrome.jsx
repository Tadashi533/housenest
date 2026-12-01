"use client";
import { usePathname } from "next/navigation";
import { SiteHeader, SiteFooter } from "@/components/Navigation";
import { CompareTray } from "@/components/CompareTray";
import { PageLoader } from "@/components/PageLoader";
import { useHouseNest } from "@/lib/store";
export function SiteChrome({ children }) {
    const admin = usePathname().startsWith("/admin");
    const { ready, error } = useHouseNest();
    if (admin)
        return <div className="min-h-screen">{children}</div>;
    if (!ready && !error)
        return <main aria-busy="true"><PageLoader fullScreen /></main>;
    return <><SiteHeader /><main className="min-h-[65vh]">{children}</main><SiteFooter /><CompareTray /></>;
}
