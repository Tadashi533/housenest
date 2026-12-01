"use client";
import { CatalogError } from "@/components/CatalogError";
import { ToastForm } from "@/components/ToastForm";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Search, SlidersHorizontal, X } from "lucide-react";
import { filterProperties } from "@/lib/properties";
import { filterLabels, propertySearchUrl, readFilters } from "@/lib/search";
import { PropertyCard } from "@/components/PropertyCard";
import { PropertyFilters } from "@/components/PropertyFilters";
import { Recommendations } from "@/components/Recommendations";
import { useHouseNest } from "@/lib/store";
export function PropertyBrowser() {
    const { properties, cities, kinds, ready, error } = useHouseNest();
    const router = useRouter();
    const search = useSearchParams();
    const filters = readFilters(search, cities, kinds);
    const requestedOpen = search.get("filters") === "open";
    const [filtersOpen, setFiltersOpen] = useState(requestedOpen);
    const list = filterProperties(properties, filters);
    const labels = filterLabels(filters);
    useEffect(() => {
        if (requestedOpen)
            setFiltersOpen(true);
    }, [requestedOpen]);
    const navigate = (next) => router.replace(propertySearchUrl(next), { scroll: false });
    const closeFilters = () => {
        setFiltersOpen(false);
        if (requestedOpen)
            navigate(filters);
    };
    const removeFilter = (key, value) => {
        const next = { ...filters };
        if (key === "amenities")
            next.amenities = next.amenities?.filter((id) => id !== value);
        else
            delete next[key];
        navigate(next);
    };
    return <>
    <section className="section-shell pt-11" aria-labelledby="property-results-title">
      <div className="flex flex-wrap items-end justify-between gap-5"><div><p className="mb-2 text-sm text-primary">Find your perfect space</p><h1 id="property-results-title" className="page-title">{filters.type === "rent" ? "Homes to rent" : filters.type === "sale" ? "Homes for sale" : "Explore properties"}</h1><p className="mt-3 text-sm text-muted-foreground" aria-live="polite">{list.length} {list.length === 1 ? "home" : "homes"}{filters.city ? ` in ${filters.city}` : " to explore"}</p></div><div className="flex flex-wrap gap-2"><button type="button" aria-expanded={filtersOpen} aria-controls="property-filters" onClick={() => setFiltersOpen(true)} className="btn-primary text-sm"><SlidersHorizontal size={17}/>Filters{labels.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white/20 px-1 text-xs">{labels.length}</span>}</button></div></div>
      <div className="mt-7 flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center">
        <ToastForm key={filters.q || "all"} className="flex min-w-0 flex-1 gap-2" role="search" onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); navigate({ ...filters, q: String(form.get("q") || "").trim() || undefined }); }}><label className="relative min-w-0 flex-1"><span className="sr-only">Search location or keyword</span><Search size={17} className="absolute left-3 top-3.5 text-muted-foreground"/><input name="q" defaultValue={filters.q || ""} placeholder="Search location or keyword" className="field !pl-10"/></label><button type="submit" aria-label="Search properties" className="btn-secondary !px-3"><ArrowRight size={18}/></button></ToastForm>
        <label className="flex items-center gap-2 text-xs text-muted-foreground"><span className="shrink-0 pl-1">Sort by</span><select className="field sm:!w-auto" value={filters.sort || ""} onChange={(event) => navigate({ ...filters, sort: ["new", "low", "high", "area"].find((sort) => sort === event.target.value) })}><option value="">Recommended</option><option value="new">Newest built</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="area">Largest floor area</option></select></label>
      </div>
      {labels.length > 0 && <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Active search filters">{labels.map(({ key, label, value }) => <button key={`${key}-${value || ""}`} type="button" onClick={() => removeFilter(key, value)} aria-label={`Remove filter: ${label}`} className="inline-flex max-w-full items-center gap-2 rounded-full border border-primary/15 bg-accent px-3 py-1.5 text-xs text-accent-foreground"><span className="truncate">{label}</span><X size={13} className="shrink-0"/></button>)}<button type="button" onClick={() => navigate({ sort: filters.sort })} className="px-2 py-2 text-xs text-muted-foreground underline underline-offset-4">Clear all</button></div>}

      {filtersOpen && <PropertyFilters properties={properties} cities={cities} kinds={kinds} filters={filters} onClose={closeFilters} onApply={(next) => { setFiltersOpen(false); navigate(next); }}/>}
      {error ? <CatalogError className="mt-7"/> : !ready ? <p className="mt-7 text-muted-foreground">Loading homes…</p> : list.length ? <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{list.map((property) => <PropertyCard p={property} key={property.id}/>)}</div> : <div className="card-panel mt-8 px-6 py-16 text-center"><span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-accent text-primary"><Search size={27}/></span><h2 className="mt-5 text-2xl">A little more room to search?</h2><p className="mx-auto mt-3 max-w-md text-sm leading-7 text-muted-foreground">No homes match all of these details. Try a wider price range, a nearby city or fewer must-haves.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><button type="button" className="btn-primary text-sm" onClick={() => setFiltersOpen(true)}>Adjust filters<SlidersHorizontal size={16}/></button><button type="button" className="btn-secondary text-sm" onClick={() => navigate({})}>See all homes<ArrowRight size={16}/></button></div></div>}
    </section>
    {ready && !error && list.length === 0 && <Recommendations title="Other homes to explore"/>}
  </>;
}
