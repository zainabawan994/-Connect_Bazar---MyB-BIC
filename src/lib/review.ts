// Shared by the client review tool and the server, so the stars shown are the stars saved.
export type Ans = "good" | "ok" | "bad";
export const Q: { key: string; q: string; label: string }[] = [
  { key: "quality", q: "How was the product quality?", label: "Quality" },
  { key: "staff", q: "Was the staff helpful?", label: "Staff" },
  { key: "price", q: "Were the prices fair?", label: "Price" },
  { key: "overall", q: "Overall experience?", label: "Overall" },
];
const SCORE: Record<Ans, number> = { good: 5, ok: 3, bad: 1 };
const WORD: Record<Ans, string> = { good: "Good", ok: "Okay", bad: "Poor" };

// Stars = average of the answered questions, rounded (0 if nothing answered).
export function ratingFrom(ans: Record<string, Ans>) {
  const v = Q.filter((q) => ans[q.key]).map((q) => SCORE[ans[q.key]]);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0;
}

// Shown as the review text when the customer doesn't write anything.
export const summaryFrom = (ans: Record<string, Ans>) =>
  Q.filter((q) => ans[q.key]).map((q) => `${q.label}: ${WORD[ans[q.key]]}`).join(" · ");

// Keeps only known question keys and answer values (client input is untrusted).
export function cleanAnswers(raw: unknown): Record<string, Ans> {
  const out: Record<string, Ans> = {};
  if (raw && typeof raw === "object")
    for (const q of Q) {
      const v = (raw as Record<string, unknown>)[q.key];
      if (v === "good" || v === "ok" || v === "bad") out[q.key] = v;
    }
  return out;
}

// self-check: mixed answers average correctly
console.assert(ratingFrom({ quality: "good", price: "bad", overall: "good" }) === 4 && ratingFrom({}) === 0, "ratingFrom");
