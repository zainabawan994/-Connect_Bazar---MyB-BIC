"use client";
import { useState } from "react";
import { addReview } from "@/lib/actions";
import { Q, ratingFrom, type Ans } from "@/lib/review";
import { Icon, type IconName } from "@/components/Icon";

const OPTS: [Ans, string, IconName][] = [["good", "Good", "up"], ["ok", "Okay", "meh"], ["bad", "Poor", "down"]];

// Customer taps answers -> stars are worked out from them. Writing a comment is optional.
export default function ReviewTool({ slug }: { shop: string; slug: string }) {
  const [ans, setAns] = useState<Record<string, Ans>>({});
  const stars = ratingFrom(ans);

  return (
    <form action={addReview} className="grid gap-4">
      <input type="hidden" name="shop" value={slug} />
      {Q.map((q) => (
        <fieldset key={q.key} className="card p-4">
          <legend className="sr-only">{q.q}</legend>
          <p className="font-bold">{q.q}</p>
          <input type="hidden" name={q.key} value={ans[q.key] ?? ""} />
          <div className="flex gap-2 mt-2">
            {OPTS.map(([v, label, icon]) => (
              <button type="button" key={v} aria-pressed={ans[q.key] === v} onClick={() => setAns({ ...ans, [q.key]: v })}
                className={`flex-1 min-h-11 inline-flex items-center justify-center gap-1.5 rounded-full border-2 border-ink font-bold text-sm ${ans[q.key] === v ? "bg-ink text-paper" : "bg-[#fffdf7]"}`}>
                <Icon name={icon} className="w-4 h-4" />{label}
              </button>
            ))}
          </div>
        </fieldset>
      ))}

      <div className="card p-4 flex items-center justify-between gap-4">
        <div>
          <p className="font-bold">Your rating</p>
          <p className="text-xs text-muted">{stars ? "Worked out from your answers" : "Answer a question to see your rating"}</p>
        </div>
        <p className="flex gap-1" role="img" aria-label={`${stars} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" filled className={`w-7 h-7 ${n <= stars ? "text-marigold" : "text-rule"}`} />)}
        </p>
      </div>

      <label className="grid gap-1 font-bold">Add a comment <span className="font-normal text-sm text-muted">(optional)</span>
        <textarea name="text" rows={3} maxLength={600} placeholder="Anything else you want to say?" className="input py-2" />
      </label>
      <input name="name" maxLength={40} placeholder="Your name (optional)" className="input" />
      <button className="btn" disabled={!stars}>Post review</button>
      <p className="text-xs text-muted">Your review is posted only when you tap the button. No rewards are given for reviews.</p>
    </form>
  );
}
