import Image from "next/image";

export function PageLoader({ fullScreen = false }) {
    return <div className={`page-loader ${fullScreen ? "page-loader-full" : ""}`} role="status" aria-live="polite" aria-atomic="true">
      <Image src="/images/housenest-mark.png" alt="" width={112} height={96} priority className="page-loader-mark h-24 w-28 object-contain"/>
      <span className="sr-only">Loading HouseNest…</span>
    </div>;
}
