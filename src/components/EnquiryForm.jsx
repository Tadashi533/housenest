"use client";
import { ToastForm } from "@/components/ToastForm";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { useEnquirySubmission } from "@/lib/use-enquiry-submission";
export function EnquiryForm({ kind }) {
    const { sending, submitEnquiry } = useEnquirySubmission();
    async function submit(e) {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const topic = String(d.get("topic") || (kind === "valuation" ? "Sell my property" : "General question"));
        const payload = { kind, name: String(d.get("name") || ""), email: String(d.get("email") || ""), phone: String(d.get("phone") || ""), subject: kind === "valuation" ? `Property valuation request: ${topic}` : `Contact request: ${topic}`, message: `${kind === "valuation" ? `Property address: ${d.get("address") || ""}\n` : ""}Topic: ${topic}\n\n${d.get("message") || "Please contact me to discuss the next steps."}` };
        const sent = await submitEnquiry(payload);
        if (!sent) return;
        if (sent.ok) {
            form.reset();
            toast.success(kind === "valuation" ? "Valuation request sent" : "Message delivered", { description: `Your enquiry has reached the team. Reference: ${sent.reference}` });
        }
        else {
            toast.error(sent.error);
        }
    }
    return <ToastForm onSubmit={submit} className="card-panel space-y-5 p-6 sm:p-8"><h2 className="text-2xl font-bold">{kind === "valuation" ? "Request a free valuation" : "Send us a message"}</h2><p className="text-sm text-muted-foreground">{kind === "valuation" ? "Tell us about your property and how we can help." : "We'd love to hear from you."}</p><div className="grid gap-4 sm:grid-cols-2"><Field label="Full name" name="name" placeholder="Your full name" autoComplete="name" minLength={2} maxLength={120} required/><Field label="Email address" name="email" placeholder="name@example.com" type="email" autoComplete="email" maxLength={160} required/><Field label="Phone number" name="phone" placeholder="Your phone number" type="tel" autoComplete="tel" minLength={7} maxLength={45} required/>{kind === "valuation" ? <Field label="Property address" name="address" placeholder="Address of your property" minLength={4} maxLength={300} required/> : <label><span className="field-label">I&apos;m interested in</span><select className="field" name="topic"><option>Buying</option><option>Renting</option><option>Selling</option><option>Other enquiry</option></select></label>}</div>{kind === "valuation" && <label className="block"><span className="field-label">I would like to</span><select className="field" name="topic"><option>Sell my property</option><option>Let my property</option><option>Request property advice</option></select></label>}<label className="block"><span className="field-label">Your message</span><textarea className="field min-h-34" name="message" minLength={4} maxLength={3000} placeholder={kind === "valuation" ? "Tell us about your home..." : "How can we help you?"} required/></label><button disabled={sending} type="submit" className="btn-primary w-full">{sending ? "Sending request…" : kind === "valuation" ? "Request valuation" : "Send message"}<ArrowRight size={17}/></button><p className="text-center text-xs text-muted-foreground">We only use your details to respond to your enquiry.</p></ToastForm>;
}
function Field({ label, ...props }) { return <label><span className="field-label">{label}</span><input className="field" {...props}/></label>; }
