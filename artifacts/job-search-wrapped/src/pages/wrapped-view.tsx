import { useRoute } from "wouter";
import { useGetWrapped } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Ghost, Calendar, Loader2 } from "lucide-react";
import { format } from "date-fns";

export default function WrappedView() {
  const [, params] = useRoute("/wrapped/:id");
  const id = params?.id;
  
  const { data: session, isLoading, isError } = useGetWrapped(id || "", {
    query: { enabled: !!id, queryKey: ["wrapped", id] }
  });

  if (isLoading) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center min-h-[50vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (isError || !session) {
    return (
      <Layout>
        <div className="flex-1 flex flex-col items-center justify-center min-h-[50vh] text-center px-4">
          <Ghost className="w-16 h-16 text-muted mb-4" />
          <h2 className="text-2xl font-bold mb-2">Session not found</h2>
          <p className="text-muted-foreground">This Wrapped session might have expired or doesn't exist.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 md:py-24 max-w-3xl flex flex-col items-center">
        <h1 className="text-3xl md:text-5xl font-black mb-12 text-center">
          <span className="text-primary">Job Search</span> Wrapped
        </h1>
        
        <div className="w-full max-w-md aspect-[3/4] bg-gradient-to-br from-card to-black border border-border rounded-2xl p-8 flex flex-col relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <Ghost className="w-48 h-48" />
          </div>
          
          <div className="flex-1 space-y-8 relative z-10">
            <div>
              <div className="text-xs uppercase tracking-widest text-primary font-bold mb-2">Persona</div>
              <h3 className="text-4xl font-black leading-none">{session.persona}</h3>
            </div>
            
            <div className="space-y-6 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Applications</div>
                  <div className="text-3xl font-bold text-white">{session.totalApplications}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Interviews</div>
                  <div className="text-3xl font-bold text-white">{session.totalInterviews}</div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Offers</div>
                  <div className="text-3xl font-bold text-primary">{session.totalOffers}</div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Ghosted</div>
                  <div className="text-3xl font-bold text-white">{session.totalGhosts}</div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="pt-8 border-t border-border/50 flex justify-between items-end relative z-10 mt-auto">
            <div>
              <div className="font-bold tracking-tight flex items-center gap-2 text-sm text-primary">
                <Ghost className="w-4 h-4" /> JSW
              </div>
              <div className="text-[10px] text-muted-foreground mt-1">
                Generated {format(new Date(session.createdAt), "MMM d, yyyy")}
              </div>
            </div>
            <div className="text-right text-xs text-muted-foreground uppercase tracking-wider font-medium">
              Season<br/>2024
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
