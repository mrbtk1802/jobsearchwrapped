import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Check } from "lucide-react";
import { Link } from "wouter";

const features = [
  "Log unlimited applications",
  "Track every status — Applied, Ghosted, Offer, and more",
  "Generate your Wrapped reveal anytime",
  "All 4 job search personas",
  "Weekly activity bar chart",
  "Downloadable share card",
  "LinkedIn & Twitter sharing",
  "100% private — stored on your device",
];

export default function Pricing() {
  return (
    <Layout>
      <div className="py-24 px-4 bg-gradient-to-b from-background to-black min-h-screen flex flex-col items-center justify-center">
        <div className="max-w-xl mx-auto text-center space-y-4 mb-12">
          <div className="inline-block px-4 py-1 rounded-full border border-primary/40 text-primary text-sm font-semibold mb-2">
            Always Free
          </div>
          <h1
            className="text-4xl md:text-6xl font-black tracking-tight"
            data-testid="text-pricing-title"
          >
            No paywalls.{" "}
            <span className="text-primary">No catch.</span>
          </h1>
          <p
            className="text-xl text-muted-foreground"
            data-testid="text-pricing-subtitle"
          >
            Job searching is hard enough. Job Search Wrapped is completely free
            — every feature, for everyone.
          </p>
        </div>

        <Card
          className="w-full max-w-lg bg-card/60 border-primary/30 shadow-[0_0_40px_rgba(34,197,94,0.08)]"
          data-testid="card-pricing-free"
        >
          <CardHeader className="pb-2">
            <div className="flex items-baseline gap-3">
              <span className="text-6xl font-black">$0</span>
              <span className="text-muted-foreground text-lg font-medium">
                forever
              </span>
            </div>
            <CardTitle className="text-xl text-muted-foreground font-medium mt-1">
              Everything included
            </CardTitle>
          </CardHeader>

          <CardContent className="pt-4">
            <ul className="space-y-3">
              {features.map((f, i) => (
                <li
                  key={i}
                  className="flex items-center gap-3 text-foreground/90"
                >
                  <Check className="w-5 h-5 text-primary flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
          </CardContent>

          <CardFooter className="pt-2">
            <Button
              className="w-full h-12 text-lg font-bold"
              asChild
              data-testid="button-start-free"
            >
              <Link href="/track">Start Tracking — It's Free</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </Layout>
  );
}
