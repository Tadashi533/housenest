import { AdminShell } from "@/components/AdminPanel";
import { ConfirmationProvider } from "@/components/ConfirmationModal";

export default function DashboardLayout({ children }) {
    return <ConfirmationProvider><AdminShell>{children}</AdminShell></ConfirmationProvider>;
}
