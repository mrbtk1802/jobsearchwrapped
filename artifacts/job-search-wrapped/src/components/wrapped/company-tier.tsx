import { useRef } from "react";
import { motion } from "framer-motion";
import html2canvas from "html2canvas";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CompanyWithTier } from "@/lib/stats";

const TIERS = [
  {
    id: "S" as const,
    label: "S Tier — The Good Ones 🟢",
    color: "text-green-400",
    bg: "bg-green-400/10 border-green-400/30",
    desc: "Responded quickly and moved you forward to an interview.",
  },
  {
    id: "A" as const,
    label: "A Tier — Decent 🔵",
    color: "text-blue-400",
    bg: "bg-blue-400/10 border-blue-400/30",
    desc: "Responded with a decision. Even a 'no' shows respect.",
  },
  {
    id: "B" as const,
    label: "B Tier — Meh 🟡",
    color: "text-yellow-400",
    bg: "bg-yellow-400/10 border-yellow-400/30",
    desc: "Still pending or slow to engage. Jury's out.",
  },
  {
    id: "F" as const,
    label: "F Tier — The Ghosts 🔴",
    color: "text-red-400",
    bg: "bg-red-400/10 border-red-400/30",
    desc: "Never responded. Their loss — not yours.",
  },
];

export function CompanyTierList({ companies }: { companies: CompanyWithTier[] }) {
  const tierRef = useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    if (!tierRef.current) return;
    try {
      const canvas = await html2canvas(tierRef.current, { backgroundColor: "#0a0a0a", scale: 2 });
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = "company-report-card.png";
      a.click();
    } catch {
      /* ignore */
    }
  };

  const hasTiers = TIERS.some((t) => companies.some((c) => c.tier === t.id));
  if (!hasTiers) return null;

  return (
    <section className="py-12 px-4">
      <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
        <div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-3xl font-black mb-1"
          >
            Company Report Card
          </motion.h2>
          <p className="text-muted-foreground text-sm">
            Not all companies deserve your energy. Here's who showed up.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleDownload} className="gap-2 shrink-0">
          <Download className="w-4 h-4" /> Save as Image
        </Button>
      </div>

      <div ref={tierRef} className="space-y-4 max-w-3xl">
        {TIERS.map((tier, ti) => {
          const cos = companies.filter((c) => c.tier === tier.id);
          if (cos.length === 0) return null;
          return (
            <motion.div
              key={tier.id}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: ti * 0.1 }}
              className={`rounded-xl border p-5 ${tier.bg}`}
            >
              <div className={`font-bold text-base mb-1 ${tier.color}`}>{tier.label}</div>
              <p className="text-xs text-muted-foreground mb-3">{tier.desc}</p>
              <div className="flex flex-wrap gap-2">
                {cos.map((c, ci) => (
                  <span
                    key={`${c.company}-${c.role}-${ci}`}
                    className="px-3 py-1 rounded-full bg-black/40 text-sm font-medium border border-white/10"
                    title={c.role}
                  >
                    {c.company}
                  </span>
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
