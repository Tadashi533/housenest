"use client";
import { Children, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Save } from "lucide-react";
import { ToastForm } from "@/components/ToastForm";

export function StepForm({ steps, children, onSubmit, busy, saving, cancelHref }) {
    const [step, setStep] = useState(0);
    const content = useRef(null);
    const previousStep = useRef(0);
    useEffect(() => {
        if (previousStep.current !== step) content.current?.focus();
        previousStep.current = step;
    }, [step]);
    return <ToastForm className="mb-6 space-y-4" onSubmit={event => {
        event.preventDefault();
        if (busy) return;
        if (step < steps.length - 1) setStep(value => value + 1);
        else return onSubmit(event);
    }}>
      <div className="admin-panel">
        <ol className="grid grid-cols-5 gap-2" aria-label="Property form steps">
          {steps.map((title, index) => <li key={title}><button type="button" disabled={index > step || busy} aria-current={index === step ? "step" : undefined} onClick={() => setStep(index)} className={`flex w-full items-center justify-center gap-2 rounded-xl px-2 py-3 text-left text-xs font-semibold transition md:justify-start ${index === step ? "bg-accent text-primary" : "text-muted-foreground hover:bg-secondary"}`}><span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${index <= step ? "bg-primary text-white" : "bg-secondary"}`}>{index < step ? <Check size={14} aria-hidden="true"/> : index + 1}</span><span className="hidden md:inline">{title}</span><span className="sr-only md:hidden">{title}</span></button></li>)}
        </ol>
        <p className="mt-4 text-sm font-medium text-muted-foreground" role="status" aria-live="polite">Step {step + 1} of {steps.length} · {steps[step]}</p>
      </div>
      {Children.toArray(children).map((child, index) => <fieldset key={steps[index]} ref={index === step ? content : undefined} tabIndex={-1} hidden={index !== step} disabled={index !== step || busy} aria-label={steps[index]} className="min-w-0 border-0 p-0 focus:outline-none">{child}</fieldset>)}
      <div className="flex flex-wrap items-center justify-between gap-3 py-2">
        <Link href={cancelHref} className="btn-secondary">Cancel</Link>
        <div className="flex gap-3">
          {step > 0 && <button type="button" disabled={busy} onClick={() => setStep(value => value - 1)} className="btn-secondary"><ArrowLeft size={16}/>Previous</button>}
          <button type="submit" disabled={busy} className="btn-primary">{step === steps.length - 1 ? <><Save size={16}/>{saving ? "Saving…" : "Save property"}</> : <>Next<ArrowRight size={16}/></>}</button>
        </div>
      </div>
    </ToastForm>;
}
