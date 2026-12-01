"use client";
import { ToastForm } from "@/components/ToastForm";
import Image from "next/image";
import { toast } from "sonner";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
export default function AdminLogin() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [pending, setPending] = useState(false);
    async function login(event) {
        event.preventDefault();
        setPending(true);
        try {
            const response = await fetch("/api/admin/login", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
            const data = await response.json().catch(() => ({}));
            if (!response.ok)
                throw new Error(data.messages?.error || data.error || "We couldn't sign you in.");
            router.replace("/admin");
            router.refresh();
        }
        catch (err) {
            toast.error(err.message || "We couldn't sign you in. Please try again.");
        }
        finally {
            setPending(false);
        }
    }
    return <div className="relative isolate flex min-h-screen items-center justify-center bg-[#f3f7f5] p-5">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[url('/images/housenest-mark.png')] bg-[length:min(105vw,1200px)_auto] bg-center bg-no-repeat opacity-[0.08]"/>
      <div className="w-full max-w-md overflow-hidden rounded-lg border border-[#dceae4] bg-white shadow-xl shadow-[#16342a]/5">
      <div className="border-b border-[#e2ede6] bg-[#172d29] px-8 py-7 text-center"><Image src="/images/housenest-logo-footer.png" width={270} height={150} alt="HouseNest Real Estate" className="mx-auto h-30 w-60 object-contain"/></div>
      <ToastForm onSubmit={login} className="space-y-5 p-8"><div className="mb-7"><p className="flex items-center gap-2 text-xs font-semibold text-primary"><ShieldCheck size={15}/>HouseNest Administration</p><h1 className="mt-2 text-2xl font-bold">Welcome back</h1><p className="mt-2 text-sm text-muted-foreground">Sign in to manage your website.</p></div>
      <label className="block"><span className="field-label">Email address</span><span className="relative block"><Mail size={17} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><input className="field !pl-10" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Your admin email"/></span></label>
      <label className="block"><span className="field-label">Password</span><span className="relative block"><LockKeyhole size={17} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><input className="field !pl-10 !pr-11" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Your password"/><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">{showPassword ? <EyeOff size={17} aria-hidden="true"/> : <Eye size={17} aria-hidden="true"/>}</button></span></label>
      <button disabled={pending} className="btn-primary w-full">{pending ? "Signing in…" : "Sign in"}<ArrowRight size={16}/></button><p className="flex justify-center gap-2 text-xs text-muted-foreground"><LockKeyhole size={13}/>Secure administrator access</p>
      </ToastForm><div className="border-t border-border px-8 py-5 text-center"><Link className="text-sm font-semibold text-primary hover:underline" href="/">Return to website</Link></div>
    </div></div>;
}
