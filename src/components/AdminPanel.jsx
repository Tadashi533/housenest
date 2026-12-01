"use client";
import { ToastForm } from "@/components/ToastForm";
import { StepForm } from "@/components/StepForm";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AdminSkeleton } from "@/components/AdminSkeleton";
import { AdminSessionActivity } from "@/components/AdminSessionActivity";
import { broadcastAdminSignOut } from "@/lib/admin-activity.mjs";
import { AdminOverview } from "@/components/AdminOverview";
import { PropertyActions } from "@/components/PropertyActions";
import { RowActions } from "@/components/RowActions";
import { useConfirmation } from "@/components/ConfirmationModal";
import { toast } from "sonner";
import { ArrowLeft, Building2, ChartColumnIncreasing, Inbox, LogOut, Menu, Plus, Save, Settings, Upload, Users, UserRound, X } from "lucide-react";
const AdminSessionContext = createContext(null);
const tabs = [
    { id: "overview", href: "/admin", label: "Overview", icon: ChartColumnIncreasing },
    { id: "properties", href: "/admin/properties", label: "Properties", icon: Building2 },
    { id: "enquiries", href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
    { id: "agents", href: "/admin/agents", label: "Agents", icon: Users },
    { id: "settings", href: "/admin/settings", label: "Settings", icon: Settings },
    { id: "profile", href: "/admin/profile", label: "Profile", icon: UserRound },
];
async function api(endpoint, options = {}) {
    const response = await fetch(`/api/admin/${endpoint}`, { credentials: "same-origin", cache: "no-store", ...options,
        headers: options.body instanceof FormData ? options.headers : { "Content-Type": "application/json", ...options.headers } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        if (response.status === 401 && ["AUTH_REQUIRED", "SESSION_EXPIRED"].includes(data.code)) {
            window.dispatchEvent(new Event("housenest:unauthorized"));
        }
        const error = new Error(data.messages?.error || data.error || "We couldn't complete this request.");
        error.status = response.status;
        throw error;
    }
    return data;
}
function useAdminData(section, setUnauthorized, enabled = true) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const request = useRef(null);
    const reload = useCallback(async () => {
        if (!enabled) return;
        request.current?.abort();
        const controller = new AbortController();
        request.current = controller;
        setLoading(true);
        try {
            const result = await api(section, { signal: controller.signal });
            if (controller.signal.aborted) return;
            setData(result);
            setError("");
        }
        catch (err) {
            if (controller.signal.aborted) return;
            if (err.status === 401)
                setUnauthorized?.(true);
            else {
                setError(err.message);
                toast.error(err.message, { id: "admin-load-error" });
            }
        }
        finally {
            if (!controller.signal.aborted) setLoading(false);
        }
    }, [section, setUnauthorized, enabled]);
    useEffect(() => {
        reload();
        return () => request.current?.abort();
    }, [reload]);
    return { data, loading, error, reload };
}
export function AdminShell({ children }) {
    const router = useRouter();
    const confirmAction = useConfirmation();
    const pathname = usePathname();
    const section = tabs.find(tab => tab.href === pathname || (tab.id !== "overview" && pathname.startsWith(`${tab.href}/`)))?.id || "overview";
    const [user, setUser] = useState(null);
    const [unauthorized, setUnauthorized] = useState(false);
    const [sessionInfo, setSessionInfo] = useState(null);
    const [sessionError, setSessionError] = useState("");
    const [sessionAttempt, setSessionAttempt] = useState(0);
    const [menu, setMenu] = useState(false);
    useEffect(() => {
        let cancelled = false;
        setSessionError("");
        api("me").then((data) => {
            if (cancelled) return;
            setUser(data.user);
            setSessionInfo(data.session);
        }).catch((err) => {
            if (cancelled) return;
            if (err.status === 401) setUnauthorized(true);
            else {
                setSessionError(err.message);
                toast.error(err.message, { id: "admin-session-error" });
            }
        });
        return () => { cancelled = true; };
    }, [sessionAttempt]);
    useEffect(() => { if (unauthorized)
        router.replace("/admin/login"); }, [unauthorized, router]);
    function logout() {
        confirmAction({
            title: "Sign out?",
            description: "You will return to the public website. Sign in again to access your dashboard.",
            confirmLabel: "Sign out",
            action: async () => {
                await api("logout", { method: "POST" });
                broadcastAdminSignOut(user.id);
                router.replace("/");
                router.refresh();
            },
        });
    }
    return <div className="min-h-screen bg-[#f3f7f5] lg:flex">
      {menu && <button type="button" onClick={() => setMenu(false)} aria-label="Close navigation" className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm lg:hidden"/>}
      <aside className={`admin-sidebar fixed inset-y-0 left-0 z-50 w-64 shrink-0 flex-col overflow-y-auto bg-[#18382f] text-white lg:sticky lg:top-0 lg:bottom-auto lg:flex lg:h-svh lg:w-56 ${menu ? "flex" : "hidden"}`}>
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-6"><Link href="/admin"><Image src="/images/housenest-logo-footer.png" alt="HouseNest" width={170} height={95} className="h-18 w-38 object-contain object-left"/></Link><button className="lg:hidden" onClick={() => setMenu(false)} aria-label="Close menu"><X /></button></div>
        <p className="px-6 pb-2 pt-7 text-[11px] font-bold uppercase tracking-wider text-white/55">Manage website</p>
        <nav aria-label="Dashboard navigation" className="space-y-1 px-3">{tabs.map(({ id, href, label, icon: Icon }) => <Link key={id} href={href} aria-current={section === id ? "page" : undefined} onClick={() => setMenu(false)} className={`flex items-center gap-3 rounded-md px-4 py-3 text-sm transition ${section === id ? "bg-[#238263] text-white" : "text-white/75 hover:bg-white/10 hover:text-white"}`}><Icon size={18}/>{label}</Link>)}</nav>
        <div className="mt-auto border-t border-white/10 px-6 py-5"><p className="text-[11px] font-semibold uppercase tracking-wide text-white/55">Signed in as</p><p className="mt-2 break-all text-xs leading-5 text-white/85">{user?.email || "Administrator"}</p></div>
      </aside>
      <div className="min-w-0 flex-1"><header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#dbe6df] bg-white/95 px-4 backdrop-blur-xl lg:px-5"><div className="flex items-center gap-3"><button type="button" className="lg:hidden" onClick={() => setMenu(!menu)} aria-label="Open menu" aria-expanded={menu}><Menu size={23}/></button><span className="text-sm font-semibold text-[#213a30]">Admin</span></div><details className="relative"><summary aria-label="Open account menu" className="grid h-10 w-10 cursor-pointer list-none place-items-center rounded-full border border-[#dce8e0] bg-white text-[#213a30] shadow-sm transition hover:bg-secondary [&::-webkit-details-marker]:hidden"><UserRound size={20}/></summary><div className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-[#dce8e0] bg-white p-2 shadow-xl"><Link href="/admin/profile" className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-[#213a30] hover:bg-secondary">Profile</Link><button type="button" onClick={logout} disabled={!user} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#213a30] hover:bg-secondary disabled:opacity-50"><LogOut size={16}/>Sign out</button></div></details></header>
        <main className="min-w-0 px-4 py-5 lg:px-5"><div className="mb-5"><p className="text-xs font-semibold text-primary">Website management</p><h1 className="mt-1 text-2xl font-bold">{section === "properties" && pathname.endsWith("/edit") ? "Edit property" : pathname === "/admin/properties/new" ? "Add property" : tabs.find((tab) => tab.id === section)?.label}</h1></div>
        {user && !unauthorized && <AdminSessionActivity userId={user.id} idleTimeoutMs={sessionInfo?.idleTimeout ? sessionInfo.idleTimeout * 1000 : undefined} onExpired={setUnauthorized}/>}
        <AdminSessionContext.Provider value={{ setUnauthorized, setUser }}>{user && !unauthorized ? children : sessionError ? <div className="admin-panel"><p role="alert" className="text-sm text-muted-foreground">{sessionError}</p><button type="button" onClick={() => setSessionAttempt((attempt) => attempt + 1)} className="btn-primary mt-4">Try again</button></div> : <AdminSkeleton section={pathname.startsWith("/admin/properties/") ? "property-editor" : section}/>}</AdminSessionContext.Provider></main>
      </div>
    </div>;
}
export function AdminPanel({ section }) {
    const session = useContext(AdminSessionContext);
    return <AdminBody key={section} section={section} unauthorized={session?.setUnauthorized} onUserUpdate={session?.setUser}/>;
}
function AdminBody({ section, unauthorized, onUserUpdate }) {
    const { data, loading, error, reload } = useAdminData(section, unauthorized, section !== "enquiries");
    if (section === "enquiries")
        return <Enquiries unauthorized={unauthorized}/>;
    if (loading && !data)
        return <AdminSkeleton section={section}/>;
    if (error)
        return <div className="admin-panel"><p role="alert" className="text-sm text-muted-foreground">{error}</p><button onClick={reload} className="btn-primary mt-4">Try again</button></div>;
    if (section === "overview")
        return <AdminOverview data={data?.overview || {}} onRefresh={reload} refreshing={loading}/>;
    if (section === "properties")
        return <Properties data={data?.items || []} reload={reload}/>;
    if (section === "agents")
        return <Agents data={data?.items || []} reload={reload}/>;
    if (section === "profile")
        return <ProfilePage user={data?.user || {}} onUserUpdate={onUserUpdate}/>;
    return <SettingsPage data={data?.settings || {}} reload={reload}/>;
}

const newProperty = { id: "", title: "", type: "sale", kind: "House", price: "", city: "", address: "", beds: 0, baths: 0, area: 0, year: new Date().getFullYear(), description: "", featured: false, status: "draft", agentId: "", images: [], features: [] };
function Properties({ data, reload }) {
    const confirmAction = useConfirmation();
    function unpublish(property) {
        confirmAction({
            title: "Unpublish property?",
            description: `“${property.title}” will be hidden from the public website. You can publish it again from the edit page.`,
            confirmLabel: "Unpublish",
            danger: true,
            action: async () => {
                await api(`properties/${property.dbId}`, { method: "DELETE" });
                toast.success("Property unpublished");
                await reload();
            },
        });
    }
    return <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">{data.length} properties in your database</p><Link href="/admin/properties/new" className="btn-primary text-sm"><Plus size={16}/>Add property</Link></div>
      <div className="admin-panel !p-0 overflow-hidden"><div className="overflow-x-auto"><table className="admin-table"><thead><tr><th>Property</th><th>Location</th><th>Price (MWK)</th><th>Status</th><th>Actions</th></tr></thead><tbody>{data.map((p) => <tr key={p.dbId}><td><div className="flex items-center gap-3"><div className="relative h-14 w-21 shrink-0 overflow-hidden rounded bg-secondary">{p.images[0] && <Image src={p.images[0]} fill alt="" className="object-cover" unoptimized/>}</div><div><span className="font-semibold">{p.title}</span><p className="text-xs text-muted-foreground">{p.type === "sale" ? "For sale" : "For rent"} · {p.kind}</p></div></div></td><td>{p.city}</td><td>{Number(p.price).toLocaleString("en-MW")}</td><td><span className={`admin-status ${p.status === "published" ? "admin-status-live" : ""}`}>{p.status}</span></td><td><PropertyActions property={p} onUnpublish={unpublish}/></td></tr>)}</tbody></table></div>{!data.length && <p className="p-8 text-center text-sm text-muted-foreground">No properties added yet. Create your first listing.</p>}</div>
    </>;
}
export function PropertyEditor({ propertyId }) {
    const router = useRouter();
    const { setUnauthorized: unauthorized } = useContext(AdminSessionContext) || {};
    const [editing, setEditing] = useState(null);
    const [agents, setAgents] = useState([]);
    const [featuresText, setFeaturesText] = useState("");
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        let cancelled = false;
        setEditing(null);
        setFailed(false);
        Promise.all([api("agents"), propertyId ? api("properties") : Promise.resolve(null)]).then(([agentData, propertyData]) => {
            if (cancelled) return;
            const items = agentData.items || [];
            setAgents(items);
            const property = propertyId ? propertyData.items?.find(item => String(item.dbId) === String(propertyId)) : { ...newProperty, agentId: items[0]?.agent_id || "" };
            if (!property) throw new Error("This property could not be found.");
            setEditing({ ...property, images: [...(property.images || [])], features: [...(property.features || [])] });
            setFeaturesText((property.features || []).join("\n"));
        }).catch(err => {
            if (cancelled) return;
            if (err.status === 401) unauthorized?.(true);
            else { setFailed(true); toast.error(err.message); }
        });
        return () => { cancelled = true; };
    }, [propertyId, unauthorized, attempt]);
    async function save(event) {
        event.preventDefault();
        setSaving(true);
        try {
            const features = [...new Set(featuresText.split("\n").map(item => item.trim()).filter(Boolean))];
            if (features.length > 30 || features.some(item => item.length > 100)) {
                throw new Error("Add up to 30 features, using no more than 100 characters per feature.");
            }
            if (editing.status === "published" && !editing.images.length) {
                throw new Error("Add at least one photo before publishing.");
            }
            const payload = { ...editing, features, price: Number(editing.price), beds: Number(editing.beds), baths: Number(editing.baths), area: Number(editing.area), year: Number(editing.year), agentId: Number(editing.agentId) };
            delete payload.id;
            delete payload.dbId;
            await api(editing.dbId ? `properties/${editing.dbId}` : "properties", { method: editing.dbId ? "PUT" : "POST", body: JSON.stringify(payload) });
            toast.success("Property saved successfully");
            router.push("/admin/properties");
        }
        catch (err) {
            toast.error(err.message);
        }
        finally {
            setSaving(false);
        }
    }
    async function upload(file) {
        if (!file)
            return;
        if (!file.size || file.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            toast.error("Choose a JPG, PNG or WebP image up to 5 MB.");
            return;
        }
        if (editing.images.length >= 20) {
            toast.error("A property can have up to 20 photos.");
            return;
        }
        const data = new FormData();
        data.set("image", file);
        setUploading(true);
        try {
            const result = await api("uploads", { method: "POST", body: data });
            setEditing((item) => ({ ...item, images: [...new Set([...(item.images || []), result.url])] }));
            toast.success("Image uploaded");
        }
        catch (err) {
            toast.error(err.message);
        }
        finally {
            setUploading(false);
        }
    }
    const field = (name, label, options = {}) => <label className="block"><span className="field-label">{label}</span><input className="field" name={name} type={options.type || "text"} min={options.min} max={options.max} minLength={options.minLength} maxLength={options.maxLength} step={options.step} value={editing[name] ?? ""} onChange={(e) => setEditing({ ...editing, [name]: e.target.value })} required={options.required !== false}/></label>;
    if (failed) return <div className="flex gap-3"><Link href="/admin/properties" className="btn-secondary">Back to properties</Link><button type="button" className="btn-primary" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>;
    if (!editing) return <AdminSkeleton section="property-editor"/>;
    if (!agents.length) return <div className="admin-panel"><h2 className="text-lg font-semibold">Add an agent first</h2><p className="mt-2 text-sm text-muted-foreground">Every property needs a contact agent. Add an agent before creating a listing.</p><Link href="/admin/agents" className="btn-primary mt-4"><Plus size={16}/>Manage agents</Link></div>;
    return <><Link href="/admin/properties" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft size={16}/>Back to properties</Link>
      <StepForm onSubmit={save} busy={saving || uploading} saving={saving} cancelHref="/admin/properties" steps={["Property information", "Location", "Details and features", "Photos", "Publishing"]}>
        <section className="admin-panel" aria-labelledby="property-information-title">
          <h2 id="property-information-title" className="text-lg font-semibold">Property information</h2>
          <p className="mt-1 text-sm text-muted-foreground">Give your listing a title, choose its type and set the price.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {field("title", "Property title", { minLength: 3, maxLength: 180 })}{field("kind", "Property type", { minLength: 2, maxLength: 70 })}
            <label><span className="field-label">Listing type</span><select className="field" value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value })}><option value="sale">For sale</option><option value="rent">For rent</option></select></label>
            {field("price", "Price in MWK", { type: "number", min: 1, max: 1000000000000, step: 1 })}
          </div>
        </section>
        <section className="admin-panel" aria-labelledby="property-location-title">
          <h2 id="property-location-title" className="text-lg font-semibold">Location</h2>
          <p className="mt-1 text-sm text-muted-foreground">Let buyers and tenants know where the property is.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">{field("city", "City / area", { minLength: 2, maxLength: 100 })}{field("address", "Street address", { minLength: 4, maxLength: 255 })}</div>
        </section>
        <section className="admin-panel" aria-labelledby="property-details-title">
          <h2 id="property-details-title" className="text-lg font-semibold">Details and features</h2>
          <p className="mt-1 text-sm text-muted-foreground">Describe the space and what makes this home stand out.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{field("beds", "Bedrooms", { type: "number", min: 0, step: 1 })}{field("baths", "Bathrooms", { type: "number", min: 0, step: 1 })}{field("area", "Floor area (m²)", { type: "number", min: 0, step: 0.01 })}{field("year", "Year built", { type: "number", min: 1800, max: new Date().getFullYear() + 3, step: 1 })}</div>
          <label className="mt-5 block"><span className="field-label">Property description</span><textarea className="field min-h-28" minLength={15} maxLength={10000} required value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })}/></label>
          <label className="mt-5 block"><span className="field-label">Features (one per line)</span><textarea className="field min-h-22" value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} aria-describedby="property-features-help"/></label><p id="property-features-help" className="mt-2 text-xs text-muted-foreground">Up to 30 features, with 100 characters per feature.</p>
        </section>
        <section className="admin-panel" aria-labelledby="property-photos-title">
          <h2 id="property-photos-title" className="text-lg font-semibold">Photos</h2>
          <p className="mb-5 mt-1 text-sm text-muted-foreground">Add clear photos of the property. The first photo is the main listing image.</p>
        <div><span className="field-label">Property images</span><div className="mb-3 flex flex-wrap gap-3">{editing.images.map((image, index) => <div key={`${image}-${index}`} className="w-32"><div className="relative h-24 overflow-hidden rounded-md bg-secondary"><Image src={image} alt={`Property photo ${index + 1}`} fill unoptimized className="object-cover"/><button type="button" onClick={() => setEditing({ ...editing, images: editing.images.filter((_, i) => i !== index) })} className="absolute right-1 top-1 rounded bg-white p-1" aria-label={`Remove photo ${index + 1}`}><X size={14}/></button></div>{index === 0 ? <p className="mt-2 text-xs font-semibold text-primary">Main photo</p> : <button type="button" className="mt-2 text-xs font-semibold text-primary hover:underline" onClick={() => setEditing({ ...editing, images: [image, ...editing.images.filter((_, i) => i !== index)] })}>Set as main photo</button>}</div>)}</div><label className="btn-secondary inline-flex cursor-pointer text-sm"><Upload size={15}/>{uploading ? "Uploading…" : "Upload image"}<input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading || editing.images.length >= 20} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; upload(file); }}/></label><p className="mt-2 text-xs text-muted-foreground">JPG, PNG or WebP, up to 5 MB each. {editing.images.length} of 20 photos.</p></div>
        </section>
        <section className="admin-panel" aria-labelledby="property-publishing-title">
          <h2 id="property-publishing-title" className="text-lg font-semibold">Publishing</h2>
          <p className="mt-1 text-sm text-muted-foreground">Assign an agent and choose how the listing appears on the website.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label><span className="field-label">Agent</span><select className="field" required value={editing.agentId} onChange={(e) => setEditing({ ...editing, agentId: Number(e.target.value) })}><option value="" disabled>Choose an agent</option>{agents.map((agent) => <option key={agent.agent_id} value={agent.agent_id}>{agent.agent_name}</option>)}</select></label>
            <label><span className="field-label">Visibility</span><select className="field" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}><option value="draft">Draft</option><option value="published">Published</option></select></label>
          </div>
          <label className="mt-5 flex items-center gap-3 text-sm"><input type="checkbox" checked={!!editing.featured} onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}/>Featured on homepage</label>
        </section>
      </StepForm>
    </>;
}
function Enquiries({ unauthorized }) {
    const [kind, setKind] = useState("all");
    const [status, setStatus] = useState("all");
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState(null);
    const [updating, setUpdating] = useState(false);
    const updateInFlight = useRef(false);
    useEffect(() => {
        const timer = setTimeout(() => { setQuery(search.trim()); setPage(1); }, 300);
        return () => clearTimeout(timer);
    }, [search]);
    const params = new URLSearchParams({ page: String(page), limit: "25" });
    if (kind !== "all") params.set("kind", kind);
    if (status !== "all") params.set("status", status);
    if (query) params.set("search", query);
    const { data, loading, error, reload } = useAdminData(`enquiries?${params}`, unauthorized);
    const items = data?.items || [];
    const total = data?.total ?? 0;
    const currentPage = data?.page || page;
    const pages = data?.pages || 1;
    async function change(id, nextStatus) {
        if (updateInFlight.current) return;
        updateInFlight.current = true;
        setUpdating(true);
        try {
            await api(`enquiries/${id}`, { method: "PATCH", body: JSON.stringify({ status: nextStatus }) });
            setSelected(old => old?.enquiry_id === id ? { ...old, enquiry_status: nextStatus } : old);
            toast.success("Status updated");
            await reload();
        } catch (err) {
            toast.error(err.message);
        } finally {
            updateInFlight.current = false;
            setUpdating(false);
        }
    }
    function filter(setValue, value) {
        setValue(value);
        setPage(1);
        setSelected(null);
    }
    return <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <label className="min-w-48 flex-1"><span className="sr-only">Search enquiries</span><input type="search" className="field" placeholder="Search name, email, reference or subject" maxLength={180} value={search} onChange={event => setSearch(event.target.value)}/></label>
        <select aria-label="Filter enquiry type" className="field max-w-60" value={kind} onChange={event => filter(setKind, event.target.value)}><option value="all">All enquiry types</option><option value="contact">Contact messages</option><option value="valuation">Valuations</option><option value="viewing">Viewing requests</option><option value="purchase">Purchase enquiries</option><option value="rental">Rental enquiries</option></select>
        <select aria-label="Filter enquiry status" className="field max-w-48" value={status} onChange={event => filter(setStatus, event.target.value)}><option value="all">All statuses</option><option value="new">New</option><option value="in_progress">In progress</option><option value="closed">Closed</option></select>
      </div>
      {error && <div className="admin-panel mb-5"><p role="alert" className="text-sm text-muted-foreground">{error}</p><button type="button" onClick={reload} className="btn-secondary mt-3">Try again</button></div>}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,.85fr)]">
        <div className="admin-panel !p-0 overflow-hidden" aria-busy={loading}>
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4"><p className="text-sm text-muted-foreground" role="status">{loading ? "Loading enquiries…" : `${total} ${total === 1 ? "message" : "messages"}`}</p><button type="button" onClick={reload} disabled={loading} className="text-xs font-semibold text-primary disabled:opacity-50">Refresh</button></div>
          <div className="divide-y divide-border">{items.map(item => <button type="button" key={item.enquiry_id} onClick={() => setSelected(item)} aria-pressed={selected?.enquiry_id === item.enquiry_id} className={`block w-full px-5 py-5 text-left hover:bg-[#f7fbf8] ${selected?.enquiry_id === item.enquiry_id ? "bg-[#eff7f2]" : ""}`}><span className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm">{item.enquiry_name}</strong><span className="text-xs text-muted-foreground">{new Date(item.enquiry_created_at).toLocaleDateString("en-GB")}</span></span><p className="mt-1 truncate text-sm">{item.enquiry_subject}</p><p className="mt-2 flex gap-3 text-xs text-muted-foreground"><span className="capitalize">{item.enquiry_kind}</span><span className="capitalize">{item.enquiry_status.replaceAll("_", " ")}</span></p></button>)}{!loading && !items.length && <p className="p-8 text-sm text-muted-foreground">{query || kind !== "all" || status !== "all" ? "No enquiries match these filters." : "No enquiries to show yet."}</p>}</div>
          {pages > 1 && <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-4"><button type="button" className="btn-secondary text-xs" disabled={loading || currentPage <= 1} onClick={() => { setPage(currentPage - 1); setSelected(null); }}>Previous</button><span className="text-xs text-muted-foreground">Page {currentPage} of {pages}</span><button type="button" className="btn-secondary text-xs" disabled={loading || currentPage >= pages} onClick={() => { setPage(currentPage + 1); setSelected(null); }}>Next</button></div>}
        </div>
        <aside className="admin-panel min-h-65">{selected ? <>
          <h2 className="text-xl font-bold">{selected.enquiry_subject}</h2><p className="mt-2 text-sm text-muted-foreground">{selected.enquiry_reference} · {selected.enquiry_name}</p>
          <div className="mt-6 space-y-3 text-sm"><p><b>Email: </b><a className="text-primary hover:underline" href={`mailto:${selected.enquiry_email}`}>{selected.enquiry_email}</a></p>{selected.enquiry_phone && <p><b>Phone: </b><a className="text-primary hover:underline" href={`tel:${selected.enquiry_phone}`}>{selected.enquiry_phone}</a></p>}{selected.property_title && <p><b>Property: </b>{selected.property_title}</p>}{selected.enquiry_preferred_date && <p><b>{selected.enquiry_kind === "rental" ? "Preferred move-in: " : "Preferred date: "}</b>{selected.enquiry_preferred_date}</p>}{selected.enquiry_offer_amount && <p><b>Proposed offer: </b>MWK {Number(selected.enquiry_offer_amount).toLocaleString("en-MW")}</p>}{selected.enquiry_rent_amount && <p><b>Monthly rent: </b>MWK {Number(selected.enquiry_rent_amount).toLocaleString("en-MW")}</p>}{selected.enquiry_tenancy_months && <p><b>Tenancy: </b>{selected.enquiry_tenancy_months} months</p>}{selected.enquiry_occupants && <p><b>Occupants: </b>{selected.enquiry_occupants}</p>}{selected.enquiry_funding && <p><b>Funding: </b>{selected.enquiry_funding}</p>}</div>
          <p className="mt-6 whitespace-pre-wrap rounded-md bg-[#f4f8f5] p-5 text-sm leading-7">{selected.enquiry_message}</p>
          <label className="mt-6 block"><span className="field-label">Message status</span><select className="field" disabled={updating} value={selected.enquiry_status} onChange={event => change(selected.enquiry_id, event.target.value)}><option value="new">New</option><option value="in_progress">In progress</option><option value="closed">Closed</option></select></label>
          <a href={`mailto:${selected.enquiry_email}?subject=${encodeURIComponent(`Re: ${selected.enquiry_subject}`)}`} className="btn-primary mt-4">Reply by email</a>
        </> : <p className="text-sm text-muted-foreground">Choose an enquiry to read its details and update its status.</p>}</aside>
      </div>
    </>;
}
function Agents({ data, reload }) {
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const confirmAction = useConfirmation();
    async function save(event) { event.preventDefault(); setSaving(true); try {
        await api(editing.agent_id ? `agents/${editing.agent_id}` : "agents", { method: editing.agent_id ? "PUT" : "POST", body: JSON.stringify({ name: editing.agent_name, email: editing.agent_email, phone: editing.agent_phone }) });
        toast.success("Agent saved");
        setEditing(null);
        await reload();
    }
    catch (err) {
        toast.error(err.message);
    } finally {
        setSaving(false);
    } }
    function remove(agent) {
        confirmAction({
            title: "Remove agent?",
            description: `“${agent.agent_name}” will be permanently removed. Agents assigned to properties must be reassigned before removal.`,
            confirmLabel: "Remove agent",
            danger: true,
            action: async () => {
                await api(`agents/${agent.agent_id}`, { method: "DELETE" });
                toast.success("Agent removed");
                await reload();
            },
        });
    }
    return <><div className="mb-5 flex justify-end"><button className="btn-primary" disabled={saving} onClick={() => setEditing({ agent_name: "", agent_email: "", agent_phone: "" })}><Plus size={16}/>Add agent</button></div>{editing && <ToastForm className="admin-panel mb-6" onSubmit={save}><h2 className="text-xl font-bold">{editing.agent_id ? "Edit agent" : "Add agent"}</h2><fieldset disabled={saving} className="mt-5 grid gap-4 border-0 p-0 sm:grid-cols-3">{[["agent_name", "Name", "text"], ["agent_email", "Email", "email"], ["agent_phone", "Phone", "tel"]].map(([key, label, type]) => <label key={key}><span className="field-label">{label}</span><input className="field" type={type} minLength={key === "agent_name" ? 2 : undefined} maxLength={key === "agent_name" ? 120 : key === "agent_email" ? 160 : 45} value={editing[key] || ""} required={key !== "agent_phone"} onChange={(e) => setEditing({ ...editing, [key]: e.target.value })}/></label>)}</fieldset><div className="mt-5 flex gap-2"><button className="btn-primary" disabled={saving}><Save size={16}/>{saving ? "Saving…" : "Save agent"}</button><button type="button" className="btn-secondary" disabled={saving} onClick={() => setEditing(null)}>Cancel</button></div></ToastForm>}
      <div className="admin-panel !p-0 overflow-hidden"><div className="overflow-x-auto"><table className="admin-table"><thead><tr><th>Agent name</th><th>Email</th><th>Phone</th><th>Actions</th></tr></thead><tbody>{data.map((a) => <tr key={a.agent_id}><td className="font-semibold">{a.agent_name}</td><td>{a.agent_email}</td><td>{a.agent_phone || "Not added"}</td><td><RowActions label={a.agent_name} onEdit={() => setEditing(a)} onRemove={() => remove(a)}/></td></tr>)}</tbody></table></div>{!data.length && <p className="p-7 text-sm text-muted-foreground">No agents have been added yet.</p>}</div></>;
}
function PasswordChange() {
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [pending, setPending] = useState(false);
    async function submit(event) {
        event.preventDefault();
        if (newPassword !== confirmPassword) {
            toast.error("The new passwords do not match.");
            return;
        }
        if (new TextEncoder().encode(newPassword).length > 72) {
            toast.error("The new password must use no more than 72 bytes. Shorten it if it contains emoji or accented characters.");
            return;
        }
        setPending(true);
        try {
            await api("password", { method: "PUT", body: JSON.stringify({ currentPassword, newPassword, confirmPassword }) });
            toast.success("Password updated successfully");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
        }
        catch (err) {
            toast.error(err.message);
        }
        finally {
            setPending(false);
        }
    }
    return <ToastForm onSubmit={submit} className="admin-panel min-w-0"><h2 className="text-xl font-bold">Change your admin password</h2><p className="mt-2 text-sm text-muted-foreground">Choose a unique password with at least 12 characters and at most 72 bytes. Emoji and accented characters can use multiple bytes.</p><div className="mt-5 grid gap-4"><label><span className="field-label">Current password</span><input className="field" name="currentPassword" type="password" autoComplete="current-password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)}/></label><label><span className="field-label">New password</span><input className="field" name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)}/></label><label><span className="field-label">Confirm new password</span><input className="field" name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}/></label></div><button disabled={pending} className="btn-secondary mt-5">{pending ? "Updating…" : "Update password"}</button></ToastForm>;
}
function ProfilePage({ user, onUserUpdate }) {
    const [values, setValues] = useState(user);
    const [savedEmail, setSavedEmail] = useState(user.email || "");
    const [currentPassword, setCurrentPassword] = useState("");
    const [saving, setSaving] = useState(false);
    const emailChanged = (values.email || "").trim().toLowerCase() !== savedEmail;
    useEffect(() => { setValues(user); setSavedEmail(user.email || ""); }, [user]);
    async function save(event) {
        event.preventDefault();
        setSaving(true);
        const payload = { name: values.name || "", email: values.email || "", phone: values.phone || "" };
        if (emailChanged) payload.currentPassword = currentPassword;
        try {
            const result = await api("profile", { method: "PUT", body: JSON.stringify(payload) });
            setValues(result.user);
            setSavedEmail(result.user.email);
            onUserUpdate?.(result.user);
            setCurrentPassword("");
            toast.success("Profile updated");
        }
        catch (err) {
            toast.error(err.message);
        }
        finally {
            setSaving(false);
        }
    }
    return <div className="grid items-start gap-5 lg:grid-cols-2"><ToastForm onSubmit={save} className="admin-panel min-w-0"><h2 className="text-xl font-bold">Your profile</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Update the details associated with your administrator account.</p><div className="mt-6 grid gap-4"><label><span className="field-label">Full name</span><input className="field" autoComplete="name" required minLength={2} maxLength={120} value={values.name || ""} onChange={(e) => setValues({ ...values, name: e.target.value })}/></label><label><span className="field-label">Email address</span><input className="field" type="email" autoComplete="email" maxLength={160} required value={values.email || ""} onChange={(e) => setValues({ ...values, email: e.target.value })}/></label>{emailChanged && <label><span className="field-label">Current password to change email</span><input className="field" type="password" autoComplete="current-password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)}/></label>}<label><span className="field-label">Phone number</span><input className="field" type="tel" autoComplete="tel" maxLength={45} value={values.phone || ""} onChange={(e) => setValues({ ...values, phone: e.target.value })}/></label></div><button className="btn-primary mt-6" disabled={saving}><Save size={16}/>{saving ? "Saving…" : "Save profile"}</button></ToastForm><PasswordChange/></div>;
}
function SettingsPage({ data, reload }) {
    const [values, setValues] = useState(data);
    const [saving, setSaving] = useState(false);
    useEffect(() => { setValues(data); }, [data]);
    async function save(event) { event.preventDefault(); setSaving(true); try {
        await api("settings", { method: "PUT", body: JSON.stringify(values) });
        toast.success("Website details updated");
        await reload();
    }
    catch (err) {
        toast.error(err.message);
    }
    finally {
        setSaving(false);
    } }
    return <ToastForm onSubmit={save} className="admin-panel min-w-0"><h2 className="text-xl font-bold">Public website details</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">These contact details are shown in the footer and Contact page. Leave unavailable details blank. Include a country code in phone numbers, for example +265.</p><div className="mt-6 grid gap-5 sm:grid-cols-2">{[["site_email", "Public email", "email"], ["site_phone", "Phone number", "tel"], ["site_phone_secondary", "Second phone number", "tel"], ["site_address", "Office address", "text"], ["site_tagline", "Homepage tagline", "text"]].map(([key, label, type]) => <label className="block" key={key}><span className="field-label">{label}</span><input className="field" type={type} maxLength={500} value={values[key] || ""} onChange={(e) => setValues({ ...values, [key]: e.target.value })}/></label>)}</div><div className="mt-7"><button className="btn-primary" disabled={saving}><Save size={16}/>{saving ? "Saving…" : "Save settings"}</button></div></ToastForm>;
}

