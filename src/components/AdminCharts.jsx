"use client";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Globe2, MessageSquare } from "lucide-react";
import { chartAxis, chartCount, enquiryRows, enquiryTypes, percentage, plotX, tickIndices, trafficRows } from "@/lib/dashboard-charts.mjs";

const count = (value) => chartCount(value).toLocaleString("en-GB");
const compact = (value) => new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 }).format(value);
const dayLabel = (date) => new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const monthLabel = (month, long = false) => new Date(`${month}-01T12:00:00`).toLocaleDateString("en-GB", { month: "short", ...(long ? { year: "numeric" } : {}) });

export function ChartCard({ title, description, action, children }) {
    return <section className="admin-panel min-w-0"><div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-base font-semibold">{title}</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p></div>{action}</div>{children}</section>;
}
function Legend({ items }) {
    return <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">{items.map((item) => <span key={item.label} className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: item.color }}/>{item.label}</span>)}</div>;
}
function usePlotWidth() {
    const ref = useRef(null);
    const [width, setWidth] = useState(640);
    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        const observer = new ResizeObserver(([entry]) => { if (entry.contentRect.width > 0) setWidth(entry.contentRect.width); });
        observer.observe(element);
        return () => observer.disconnect();
    }, []);
    return [ref, width];
}
function keyIndex(event, active, length, select) {
    if (!length || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    select(event.key === "Home" ? 0 : event.key === "End" ? length - 1 : Math.max(0, Math.min(length - 1, active + (event.key === "ArrowRight" ? 1 : -1))));
}
function EmptyChart({ icon: Icon, title, children }) {
    return <div className="admin-card grid h-64 place-items-center bg-secondary/60 px-5 text-center"><div><Icon size={30} className="mx-auto text-primary/60"/><p className="mt-3 text-sm font-semibold">{title}</p><p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-muted-foreground">{children}</p></div></div>;
}
function Grid({ ticks, left, right, y }) {
    return ticks.map((value) => <g key={value}><line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke="#e2eae5" strokeDasharray={value ? "4 5" : undefined}/><text x={left - 8} y={y(value) + 4} textAnchor="end" fontSize="11" fill="#71807c">{compact(value)}</text></g>);
}

export function TrafficChart({ rows = [], trackingSince }) {
    const [days, setDays] = useState(30);
    const [selected, setSelected] = useState(null);
    const [ref, width] = usePlotWidth();
    const id = useId().replaceAll(":", "");
    const data = trafficRows(rows, days, trackingSince);
    const height = 256, left = 38, right = Math.max(left + 1, width - 16), top = 20, bottom = height - 32;
    const axis = chartAxis(data.flatMap((row) => [row.views, row.visitors]));
    const x = (index) => plotX(index, data.length, left, right);
    const y = (value) => bottom - value / axis.maximum * (bottom - top);
    const line = (key) => data.map((row, index) => `${index ? "L" : "M"}${x(index)},${y(row[key])}`).join(" ");
    const area = (key) => data.length > 1 ? `${line(key)} L${x(data.length - 1)},${bottom} L${x(0)},${bottom} Z` : "";
    const activeIndex = selected === null ? data.length - 1 : Math.min(selected, data.length - 1);
    const active = data[activeIndex];
    const hasData = data.some((row) => row.views > 0 || row.visitors > 0);
    function point(event) {
        const bounds = event.currentTarget.getBoundingClientRect();
        const position = (event.clientX - bounds.left) / bounds.width * width;
        setSelected(data.length <= 1 ? 0 : Math.max(0, Math.min(data.length - 1, Math.round((position - left) / (right - left) * (data.length - 1)))));
    }
    return <ChartCard title="Website traffic" description="Daily unique browsers and page views" action={<div className="flex rounded-lg bg-secondary p-1" role="group" aria-label="Traffic period">{[7, 30].map((value) => <button type="button" key={value} aria-pressed={days === value} onClick={() => { setDays(value); setSelected(null); }} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${days === value ? "bg-white text-primary shadow-sm" : "text-muted-foreground"}`}>{value} days</button>)}</div>}>
        <div className="mb-3 flex min-h-8 flex-wrap items-center justify-between gap-3"><Legend items={[{ label: "Visitors", color: "#168467" }, { label: "Page views", color: "#38bdf8" }]}/>{active && <p id={`${id}-summary`} className="text-xs leading-5 text-muted-foreground" aria-live="polite">{dayLabel(active.date)} <span className="ml-2 font-semibold text-foreground">{count(active.visitors)} {active.visitors === 1 ? "visitor" : "visitors"} · {count(active.views)} {active.views === 1 ? "view" : "views"}</span></p>}</div>
        <div ref={ref} className="min-w-0 w-full" data-chart="traffic">
            {hasData ? <svg viewBox={`0 0 ${width} ${height}`} className="block h-64 w-full" role="img" aria-label="Daily visitors and page views. Use left and right arrow keys to explore dates." aria-describedby={`${id}-summary`} tabIndex={0} onKeyDown={(event) => keyIndex(event, activeIndex, data.length, setSelected)} onPointerMove={point} onPointerDown={point} onPointerLeave={() => setSelected(null)} style={{ touchAction: "pan-y" }}>
                <defs>{[{ key: "views", color: "#38bdf8" }, { key: "visitors", color: "#168467" }].map(({ key, color }) => <linearGradient key={key} id={`${id}-${key}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".2"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient>)}</defs>
                <Grid ticks={axis.ticks} left={left} right={right} y={y}/>
                {[{ key: "views", color: "#38bdf8" }, { key: "visitors", color: "#168467" }].map(({ key, color }) => <g key={key} data-series={key}><path d={area(key)} fill={`url(#${id}-${key})`}/><path d={line(key)} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round"/>{data.map((row, index) => <circle key={row.date} cx={x(index)} cy={y(row[key])} r={index === activeIndex ? 4 : 2.5} fill={color} stroke="white" strokeWidth="1.5"/>)}</g>)}
                {active && <line x1={x(activeIndex)} x2={x(activeIndex)} y1={top} y2={bottom} stroke="#b7cfc3" strokeDasharray="3 4" pointerEvents="none"/>}
                {tickIndices(data.length, width).map((index) => <text key={data[index].date} x={x(index)} y={height - 8} textAnchor={data.length === 1 ? "middle" : index === 0 ? "start" : index === data.length - 1 ? "end" : "middle"} fontSize="11" fill="#71807c">{dayLabel(data[index].date)}</text>)}
            </svg> : <EmptyChart icon={Globe2} title="No traffic in this period">Recorded visits will appear here as people browse the public website.</EmptyChart>}
        </div>
        <p className="mt-3 text-[11px] leading-5 text-muted-foreground">{trackingSince ? `Tracking since ${dayLabel(trackingSince)}. Dates before tracking began are excluded. ` : "Tracking starts with the first public visit. "}Visitors are counted by browser. Admin pages are excluded.</p>
        <table className="sr-only"><caption>Daily website traffic</caption><thead><tr><th>Date</th><th>Visitors</th><th>Page views</th></tr></thead><tbody>{data.map((row) => <tr key={row.date}><td>{row.date}</td><td>{row.visitors}</td><td>{row.views}</td></tr>)}</tbody></table>
    </ChartCard>;
}

export function ListingChart({ mix = {} }) {
    const segments = [{ label: "For sale", value: chartCount(mix.sale), color: "#168467" }, { label: "For rent", value: chartCount(mix.rent), color: "#a78bfa" }, { label: "Drafts", value: chartCount(mix.draft), color: "#fbbf24" }];
    const total = segments.reduce((sum, item) => sum + item.value, 0);
    const circumference = 2 * Math.PI * 66;
    let offset = 0;
    return <ChartCard title="Listing portfolio" description="Published homes and listings in draft" action={<Link href="/admin/properties" aria-label="Manage properties" className="rounded-lg p-2 text-primary hover:bg-accent"><ArrowRight size={17}/></Link>}>
        <div className="relative mx-auto w-52 max-w-full" data-chart="listings"><svg viewBox="0 0 180 180" className="block w-full" role="img" aria-label={segments.map((item) => `${item.value} ${item.label.toLowerCase()}`).join(", ")}><circle cx="90" cy="90" r="66" fill="none" stroke="#edf2ef" strokeWidth="20"/>{segments.filter((item) => item.value > 0).map((item) => { const length = percentage(item.value, total) / 100 * circumference; const start = offset; offset += length; return <circle key={item.label} cx="90" cy="90" r="66" fill="none" stroke={item.color} strokeWidth="20" strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-start} transform="rotate(-90 90 90)"/>; })}</svg><div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><strong className="text-3xl font-bold tabular-nums" title={count(total)}>{total >= 100000 ? compact(total) : count(total)}</strong><span className="mt-1 text-xs text-muted-foreground">{total ? "total listings" : "No listings yet"}</span></div></div>
        <div className="mt-3 space-y-3">{segments.map((item) => <div key={item.label} className="flex items-center justify-between text-sm"><span className="inline-flex items-center gap-2 text-muted-foreground"><span className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }}/>{item.label}</span><strong className="font-semibold tabular-nums">{count(item.value)}</strong></div>)}</div>
    </ChartCard>;
}

export function EnquiryChart({ rows = [] }) {
    const [ref, width] = usePlotWidth();
    const [selected, setSelected] = useState(null);
    const id = useId().replaceAll(":", "");
    const data = enquiryRows(rows);
    const axis = chartAxis(data.map((row) => row.total));
    const height = 256, left = 38, right = Math.max(left + 1, width - 12), top = 26, bottom = height - 32;
    const slot = (right - left) / Math.max(1, data.length);
    const barWidth = Math.min(44, slot * .58);
    const x = (index) => left + slot * (index + .5);
    const y = (value) => bottom - value / axis.maximum * (bottom - top);
    const activeIndex = selected === null ? data.length - 1 : Math.min(selected, data.length - 1);
    const active = data[activeIndex];
    const hasData = data.some((row) => row.total > 0);
    function point(event) {
        const bounds = event.currentTarget.getBoundingClientRect();
        setSelected(Math.max(0, Math.min(data.length - 1, Math.floor(((event.clientX - bounds.left) / bounds.width * width - left) / slot))));
    }
    return <ChartCard title="Enquiry activity" description="Messages received over the last six months" action={<Link href="/admin/enquiries" className="text-xs font-semibold text-primary">View inbox</Link>}>
        <Legend items={enquiryTypes}/>
        <div ref={ref} className="mt-4 min-w-0 w-full" data-chart="enquiries">
            {hasData ? <svg viewBox={`0 0 ${width} ${height}`} className="block h-64 w-full" role="img" aria-label="Monthly enquiries by type, including rentals. Use left and right arrow keys to explore months." aria-describedby={`${id}-summary`} tabIndex={0} onKeyDown={(event) => keyIndex(event, activeIndex, data.length, setSelected)} onPointerMove={point} onPointerDown={point} style={{ touchAction: "pan-y" }}>
                <Grid ticks={axis.ticks} left={left} right={right} y={y}/>
                {data.map((row, index) => {
                    let cumulative = 0;
                    return <g key={row.month} data-month={row.month}><title>{monthLabel(row.month, true)}: {row.total} enquiries. {enquiryTypes.map((type) => `${row[type.key]} ${type.label.toLowerCase()}`).join(", ")}</title>
                        <defs><clipPath id={`${id}-${index}`}><rect x={x(index) - barWidth / 2} y={y(row.total)} width={barWidth} height={bottom - y(row.total)} rx="4"/></clipPath></defs>
                        <g clipPath={`url(#${id}-${index})`}>{enquiryTypes.map((type) => { const start = cumulative; cumulative += row[type.key]; return row[type.key] > 0 && <rect key={type.key} data-enquiry-kind={type.key} x={x(index) - barWidth / 2} y={y(cumulative)} width={barWidth} height={y(start) - y(cumulative)} fill={type.color}/>; })}</g>
                        <text x={x(index)} y={Math.max(12, y(row.total) - 8)} textAnchor="middle" fontSize="11" fill="#344844">{compact(row.total)}</text>
                        <text x={x(index)} y={height - 8} textAnchor="middle" fontSize="11" fill="#71807c">{monthLabel(row.month)}</text>
                    </g>;
                })}
            </svg> : <EmptyChart icon={MessageSquare} title="No enquiries in this period">New contact, viewing, valuation, purchase and rental enquiries will appear here.</EmptyChart>}
        </div>
        {hasData && active && <p id={`${id}-summary`} className="mt-3 text-xs leading-6 text-muted-foreground" aria-live="polite"><strong className="font-semibold text-foreground">{monthLabel(active.month, true)} · {count(active.total)} enquiries</strong><br/>{enquiryTypes.map((type) => `${type.label}: ${count(active[type.key])}`).join(" · ")}</p>}
        <table className="sr-only"><caption>Monthly enquiry activity</caption><thead><tr><th>Month</th>{enquiryTypes.map((type) => <th key={type.key}>{type.label}</th>)}<th>Total</th></tr></thead><tbody>{data.map((row) => <tr key={row.month}><td>{row.month}</td>{enquiryTypes.map((type) => <td key={type.key}>{row[type.key]}</td>)}<td>{row.total}</td></tr>)}</tbody></table>
    </ChartCard>;
}
