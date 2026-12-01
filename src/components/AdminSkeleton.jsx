"use client";
import { usePathname } from "next/navigation";

function Bone({ className = "" }) {
    return <div className={`admin-skeleton rounded-md ${className}`}/>;
}
function TableSkeleton({ properties = false }) {
    return <div className="admin-panel !p-0 overflow-hidden">
      <div className={`grid gap-5 border-b border-border bg-secondary p-5 ${properties ? "grid-cols-[2fr_1fr_1fr_1fr_1fr]" : "grid-cols-4"}`}>{Array.from({ length: properties ? 5 : 4 }, (_, i) => <Bone key={i} className="h-3 w-16 max-w-full"/>)}</div>
      {Array.from({ length: 5 }, (_, row) => <div key={row} className={`grid items-center gap-5 border-b border-border p-5 last:border-0 ${properties ? "grid-cols-[2fr_1fr_1fr_1fr_1fr]" : "grid-cols-4"}`}>
        <div className="flex min-w-0 items-center gap-3">{properties && <Bone className="h-14 w-21 shrink-0"/>}<div className="w-full space-y-2"><Bone className="h-3 w-full max-w-36"/>{properties && <Bone className="h-3 w-20"/>}</div></div>
        {Array.from({ length: properties ? 4 : 3 }, (_, column) => <Bone key={column} className="h-3 w-full max-w-24"/>)}
      </div>)}
    </div>;
}
export function AdminSkeleton({ section: suppliedSection }) {
    const pathname = usePathname();
    const section = suppliedSection || (pathname.startsWith("/admin/properties/") ? "property-editor" : pathname.split("/")[2]) || "overview";
    let content;
    if (section === "property-editor") {
        content = <><Bone className="mb-4 h-5 w-36"/><div className="space-y-4"><div className="admin-panel"><div className="grid grid-cols-5 gap-2">{Array.from({ length: 5 }, (_, i) => <Bone key={i} className="h-12 w-full"/>)}</div><Bone className="mt-4 h-4 w-56 max-w-full"/></div><div className="admin-panel"><Bone className="h-6 w-44"/><Bone className="mt-2 h-3 w-full max-w-lg"/><div className="mt-5 grid gap-4 sm:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <div key={i}><Bone className="mb-2 h-3 w-28"/><Bone className="h-11 w-full"/></div>)}</div></div><div className="flex justify-between gap-3 py-2"><Bone className="h-11 w-24"/><Bone className="h-11 w-28"/></div></div></>;
    } else if (section === "overview") {
        content = <div className="space-y-5"><Bone className="h-24 w-full admin-card"/><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">{Array.from({ length: 6 }, (_, i) => <div key={i} className="admin-panel"><div className="flex items-center justify-between gap-3"><Bone className="h-3 w-24"/><Bone className="h-9 w-9"/></div><Bone className="mt-4 h-9 w-16"/><Bone className="mt-3 h-3 w-full"/></div>)}</div><div className="grid gap-5 xl:grid-cols-[minmax(0,1.8fr)_minmax(280px,1fr)]">{[0, 1].map(i => <div key={i} className="admin-panel"><Bone className="h-5 w-40"/><Bone className="mt-2 h-3 w-56 max-w-full"/>{i === 0 ? <Bone className="mt-6 h-64 w-full"/> : <><Bone className="mx-auto mt-6 h-48 w-48 !rounded-full"/><Bone className="mt-5 h-16 w-full"/></>}</div>)}</div><div className="grid gap-5 lg:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <div key={i} className="admin-panel"><Bone className="h-5 w-40"/><Bone className="mt-2 h-3 w-56 max-w-full"/><Bone className="mt-6 h-48 w-full"/></div>)}</div></div>;
    } else if (section === "properties" || section === "agents") {
        content = <><div className="mb-5 flex h-11 items-center justify-between">{section === "properties" ? <Bone className="h-3 w-36"/> : <span/>}<Bone className="h-11 w-36"/></div><TableSkeleton properties={section === "properties"}/></>;
    } else if (section === "enquiries") {
        content = <><div className="mb-5 flex items-center gap-3"><Bone className="h-11 w-60"/><Bone className="h-3 w-20"/></div><div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,.85fr)]"><div className="admin-panel !p-0">{Array.from({ length: 4 }, (_, i) => <div key={i} className="space-y-3 border-b border-border p-5 last:border-0"><Bone className="h-3 w-32"/><Bone className="h-3 w-3/4"/><Bone className="h-3 w-24"/></div>)}</div><div className="admin-panel min-h-65"><Bone className="h-3 w-full max-w-80"/></div></div></>;
    } else {
        content = <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,1fr)]"><div className="admin-panel min-w-0"><Bone className="h-6 w-56 max-w-full"/><Bone className="mt-3 h-3 w-full"/><div className="mt-6 grid gap-5 sm:grid-cols-2">{Array.from({ length: 4 }, (_, i) => <div key={i}><Bone className="mb-2 h-3 w-28"/><Bone className="h-11 w-full"/></div>)}</div><Bone className="mt-7 h-11 w-40"/></div><div className="admin-panel min-w-0"><Bone className="h-6 w-64 max-w-full"/><Bone className="mt-3 h-3 w-3/4"/><div className="mt-5 grid gap-4">{[0, 1].map(i => <div key={i}><Bone className="mb-2 h-3 w-28"/><Bone className="h-11 w-full"/></div>)}</div><Bone className="mt-5 h-11 w-40"/></div></div>;
    }
    return <div role="status" aria-live="polite" aria-busy="true" data-admin-skeleton={section}><span className="sr-only">Loading {section === "settings" ? "settings" : section}…</span><div aria-hidden="true">{content}</div></div>;
}
