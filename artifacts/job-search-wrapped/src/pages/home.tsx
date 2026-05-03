import { useState } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { useJoinWaitlist, useGetStats, getGetStatsQueryKey } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Ghost, BarChart2, Share2, Sparkles, Loader2 } from "lucide-react";

export default function Home() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  
  const { data: stats } = useGetStats({
    query: { queryKey: getGetStatsQueryKey() }
  });
  
  const joinWaitlist = useJoinWaitlist();

  const handleJoinWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    
    joinWaitlist.mutate(
      { data: { email } },
      {
        onSuccess: () => {
          toast({
            title: "You're on the list",
            description: "We'll let you know when the next season drops.",
          });
          setEmail("");
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to join waitlist. Please try again.",
            variant: "destructive"
          });
        }
      }
    );
  };

  return (
    <Layout>
      <div className="flex flex-col min-h-[calc(100vh-8rem)]">
        {/* Hero Section */}
        <section className="flex-1 flex flex-col items-center justify-center text-center px-4 py-24 bg-gradient-to-b from-background to-black relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none" />
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="max-w-3xl mx-auto space-y-8 relative z-10"
          >
            <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-foreground" data-testid="text-hero-title">
              Your Job Search,<br/>
              <span className="text-primary">Wrapped.</span>
            </h1>
            
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto" data-testid="text-hero-subtitle">
              The Spotify Wrapped for people who've survived rejections, ghostings, and sleepless nights. Turn your struggle into a cinematic story.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Button size="lg" className="h-14 px-8 text-lg font-bold w-full sm:w-auto" asChild data-testid="button-start-tracking">
                <Link href="/track">Start Tracking Now</Link>
              </Button>
            </div>
            
            {stats && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: 1 }}
                className="pt-8 flex items-center justify-center gap-8 text-sm text-muted-foreground"
                data-testid="stats-ticker"
              >
                <div className="flex flex-col items-center">
                  <span className="text-2xl font-bold text-foreground">{stats.totalWraps.toLocaleString()}</span>
                  <span>Wraps Generated</span>
                </div>
                <div className="w-px h-8 bg-border"></div>
                <div className="flex flex-col items-center">
                  <span className="text-2xl font-bold text-foreground">{stats.totalWaitlist.toLocaleString()}</span>
                  <span>Seekers Waiting</span>
                </div>
              </motion.div>
            )}
          </motion.div>
        </section>

        {/* Features */}
        <section className="py-24 bg-black px-4">
          <div className="max-w-6xl mx-auto">
            <div className="grid md:grid-cols-3 gap-8">
              <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.1 }}>
                <Card className="bg-card/50 border-border/50 h-full">
                  <CardHeader>
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-4">
                      <BarChart2 className="w-6 h-6" />
                    </div>
                    <CardTitle>Brutal Honesty</CardTitle>
                    <CardDescription>We don't sugarcoat it. See your true conversion rates, peak grind weeks, and total rejections.</CardDescription>
                  </CardHeader>
                </Card>
              </motion.div>
              
              <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 }}>
                <Card className="bg-card/50 border-border/50 h-full">
                  <CardHeader>
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-4">
                      <Ghost className="w-6 h-6" />
                    </div>
                    <CardTitle>Ghosting Map</CardTitle>
                    <CardDescription>A visual tribute to the companies that left you on read. Not your loss, their loss.</CardDescription>
                  </CardHeader>
                </Card>
              </motion.div>
              
              <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 }}>
                <Card className="bg-card/50 border-border/50 h-full">
                  <CardHeader>
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-4">
                      <Share2 className="w-6 h-6" />
                    </div>
                    <CardTitle>Share the Pain</CardTitle>
                    <CardDescription>Generate a beautiful, cinematic summary card to share your persona on LinkedIn or Twitter.</CardDescription>
                  </CardHeader>
                </Card>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Waitlist */}
        <section className="py-24 bg-gradient-to-t from-background to-black px-4 text-center">
          <div className="max-w-2xl mx-auto space-y-8">
            <h2 className="text-3xl md:text-4xl font-bold">Join the next season</h2>
            <p className="text-muted-foreground text-lg">
              We're building more features to track and roast the job search process. Drop your email to get early access.
            </p>
            
            <form onSubmit={handleJoinWaitlist} className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
              <Input 
                type="email" 
                placeholder="you@grind.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-12 text-lg bg-background/50 border-border/50 focus-visible:ring-primary"
                data-testid="input-waitlist-email"
              />
              <Button 
                type="submit" 
                size="lg" 
                className="h-12 px-8 font-bold" 
                disabled={joinWaitlist.isPending}
                data-testid="button-join-waitlist"
              >
                {joinWaitlist.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Join Waitlist"}
              </Button>
            </form>
          </div>
        </section>
      </div>
    </Layout>
  );
}
