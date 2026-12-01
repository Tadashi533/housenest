"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { getProperty } from "@/lib/properties";
import { emptyStore, normalizeStoredData } from "@/lib/store-data.mjs";

const KEY = "housenest-v2";
const StoreContext = createContext(null);

export function StoreProvider({ children }) {
    const [data, setData] = useState(emptyStore);
    const [properties, setProperties] = useState([]);
    const [settings, setSettings] = useState({});
    const [ready, setReady] = useState(false);
    const [error, setError] = useState("");
    const [loadAttempt, setLoadAttempt] = useState(0);
    const dataRef = useRef(data);

    const updateData = useCallback((update) => {
        const next = update(dataRef.current);
        dataRef.current = next;
        setData(next);
    }, []);

    useEffect(() => {
        try {
            const stored = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem("housenest-v1") || "{}");
            updateData(() => normalizeStoredData(stored));
        } catch {
            updateData(emptyStore);
        }
        function syncStorage(event) {
            if (event.key !== KEY && event.key !== null) return;
            try {
                updateData(() => normalizeStoredData(JSON.parse(event.newValue || "{}")));
            } catch {
                // Keep the current collection if another tab writes invalid data.
            }
        }
        window.addEventListener("storage", syncStorage);
        return () => window.removeEventListener("storage", syncStorage);
    }, [updateData]);

    useEffect(() => {
        let cancelled = false;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        setReady(false);
        setError("");

        async function loadListings() {
            try {
                const response = await fetch("/api/properties", { cache: "no-store", signal: controller.signal });
                if (!response.ok) throw new Error("Listings are temporarily unavailable. Please try again.");
                const listing = await response.json();
                if (!Array.isArray(listing.items)) throw new Error("We couldn't read the property listings. Please try again.");
                if (cancelled) return;
                const items = listing.items;
                const validIds = (ids) => ids.filter((id) => !!getProperty(id, items));
                setProperties(items);
                updateData((current) => ({
                    ...current,
                    saved: validIds(current.saved),
                    cart: validIds(current.cart).filter((id) => getProperty(id, items)?.type === "sale"),
                    compare: validIds(current.compare),
                    recent: validIds(current.recent),
                }));
                toast.dismiss("catalog-load-error");
            } catch (err) {
                if (cancelled) return;
                const message = err.name === "AbortError" ? "Loading homes took too long. Please try again." : err.message || "We couldn't load properties.";
                setError(message);
                toast.error(message, { id: "catalog-load-error" });
            } finally {
                if (!cancelled) setReady(true);
            }
        }

        async function loadSettings() {
            try {
                const response = await fetch("/api/settings", { cache: "no-store", signal: controller.signal });
                if (!response.ok) return;
                const config = await response.json();
                if (!cancelled && config.settings && typeof config.settings === "object") setSettings(config.settings);
            } catch {
                // A contact-settings outage must not prevent browsing listings.
            }
        }

        loadListings();
        loadSettings();
        return () => {
            cancelled = true;
            clearTimeout(timeout);
            controller.abort();
        };
    }, [loadAttempt, updateData]);

    useEffect(() => {
        if (!ready || error) return;
        try {
            localStorage.setItem(KEY, JSON.stringify(data));
        } catch {
            // Collections remain available for the current session without storage.
        }
    }, [data, ready, error]);

    const retryLoad = useCallback(() => setLoadAttempt((attempt) => attempt + 1), []);
    const toggleSaved = useCallback((id) => {
        if (!getProperty(id, properties)) return;
        const exists = dataRef.current.saved.includes(id);
        updateData((current) => ({ ...current, saved: exists ? current.saved.filter((value) => value !== id) : [...current.saved, id] }));
        toast.success(exists ? "Removed from saved homes" : "Added to saved homes");
    }, [properties, updateData]);

    const toggleCart = useCallback((id) => {
        if (getProperty(id, properties)?.type !== "sale") return;
        const exists = dataRef.current.cart.includes(id);
        updateData((current) => ({ ...current, cart: exists ? current.cart.filter((value) => value !== id) : [...current.cart, id] }));
        toast.success(exists ? "Removed from your basket" : "Home added to your basket");
    }, [properties, updateData]);

    const toggleCompare = useCallback((id) => {
        if (!getProperty(id, properties)) return;
        const current = dataRef.current;
        if (current.compare.includes(id)) {
            updateData((value) => ({ ...value, compare: value.compare.filter((value) => value !== id) }));
            toast("Removed from comparison");
        } else if (current.compare.length >= 3) {
            toast.info("Compare up to 3 properties at once");
        } else {
            updateData((value) => ({ ...value, compare: [...value.compare, id] }));
            toast.success("Added to compare");
        }
    }, [properties, updateData]);

    const clearCompare = useCallback(() => updateData((current) => ({ ...current, compare: [] })), [updateData]);
    const visit = useCallback((id) => {
        if (getProperty(id, properties)) updateData((current) => ({ ...current, recent: [id, ...current.recent.filter((value) => value !== id)].slice(0, 6) }));
    }, [properties, updateData]);

    const createOffer = useCallback((record) => {
        updateData((current) => ({ ...current, cart: current.cart.filter((id) => id !== record.propertyId), offers: [record, ...current.offers.filter((value) => value.reference !== record.reference)].slice(0, 30) }));
        try {
            localStorage.setItem(KEY, JSON.stringify(dataRef.current));
        } catch {
            // The receipt remains available in this session.
        }
    }, [updateData]);

    const cities = useMemo(() => [...new Set(properties.map((property) => property.city))].sort(), [properties]);
    const kinds = useMemo(() => [...new Set(properties.map((property) => property.kind))].sort(), [properties]);
    const value = useMemo(() => ({ data, ready, error, properties, settings, cities, kinds, retryLoad, toggleSaved, toggleCart, toggleCompare, clearCompare, visit, createOffer }), [data, ready, error, properties, settings, cities, kinds, retryLoad, toggleSaved, toggleCart, toggleCompare, clearCompare, visit, createOffer]);
    return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useHouseNest() {
    const value = useContext(StoreContext);
    if (!value) throw new Error("StoreProvider is missing");
    return value;
}
