import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import PhoneCodeBox from "@/components/auth/PhoneCodeBox";

/** Main mobile change: code to the old (verified) number first, then code to the new number; the server swaps it only after both. */
export default function PhoneChangeBox({ oldPhone, oldVerified, dial, onDone, onCancel }: { oldPhone: string; oldVerified: boolean; dial: string; onDone: () => void; onCancel: () => void }) {
  const [step, setStep] = useState<"old" | "new">(oldVerified && oldPhone ? "old" : "new");
  const [num, setNum] = useState("");
  const [go, setGo] = useState(false);
  const full = num.trim().startsWith("+") || !dial ? num.trim() : `${dial} ${num.trim()}`;
  return (
    <div className="space-y-3 rounded-2xl border-[3px] border-primary bg-primary/5 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-base font-bold">মূল মোবাইল নম্বর বদলান</p>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>বাতিল</Button>
      </div>
      {step === "old" ? (
        <>
          <p className="text-sm font-semibold">ধাপ ১: আগে পুরানো নম্বরে (<span data-no-tx>{oldPhone}</span>) কোড নিয়ে মেলান</p>
          <PhoneCodeBox phone={oldPhone} purpose="change_old" onVerified={() => setStep("new")} />
        </>
      ) : (
        <>
          <p className="text-sm font-semibold">{oldVerified && oldPhone ? "ধাপ ২: নতুন নম্বর লিখে কোড মেলান" : "নতুন নম্বর লিখে কোড মেলান"}</p>
          <div className="flex gap-2">
            <span className="grid h-11 w-20 shrink-0 place-items-center rounded-xl border border-input bg-muted text-sm font-bold" data-no-tx>{dial || "+"}</span>
            <Input inputMode="tel" maxLength={30} value={num} data-no-tx placeholder="নতুন মোবাইল নম্বর" onChange={(e) => { setNum(e.target.value.replace(/[^0-9 \-+]/g, "")); setGo(false); }} />
            {!go && <Button type="button" disabled={num.replace(/\D/g, "").length < 7} onClick={() => setGo(true)}>পরের ধাপ</Button>}
          </div>
          {go && <PhoneCodeBox key={full} phone={full} purpose="change_new" onVerified={onDone} />}
        </>
      )}
      <p className="text-xs text-muted-foreground">নতুন নম্বর দিয়েই এখন থেকে মোবাইলে লগইন হবে, পুরানো নম্বরে আর হবে না।</p>
    </div>
  );
}
