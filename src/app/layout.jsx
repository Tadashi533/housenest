import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { SiteChrome } from "@/components/SiteChrome";
import { AppToaster } from "@/components/AppToaster";
import { VisitorTracker } from "@/components/VisitorTracker";
import { getSiteUrl } from "@/lib/environment.mjs";
export const metadata = { metadataBase: new URL(getSiteUrl()), title: { default: "HouseNest - Find or list a home", template: "%s - HouseNest" }, description: "Find houses for sale and rent, or list your property on HouseNest. Browse homes, compare options and connect with property owners and agents.", robots: { index: true, follow: true }, icons: { icon: "/icon.png" } };
export const viewport = { width: "device-width", initialScale: 1 };
export default function RootLayout({ children }) {
    return <html lang="en"><body><StoreProvider><VisitorTracker /><SiteChrome>{children}</SiteChrome><AppToaster /></StoreProvider></body></html>;
}
