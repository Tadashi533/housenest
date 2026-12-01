"use client";
import { usePathname } from "next/navigation";
import { AdminSkeleton } from "@/components/AdminSkeleton";
import { PageLoader } from "@/components/PageLoader";

export default function Loading() {
    const pathname = usePathname();
    if (pathname === "/admin" || pathname.startsWith("/admin/"))
        return <AdminSkeleton />;
    return <PageLoader />;
}
