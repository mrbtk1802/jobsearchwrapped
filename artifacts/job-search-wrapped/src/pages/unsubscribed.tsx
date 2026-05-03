import { useEffect, useState } from "react";
import { useSearch } from "wouter";
import { motion } from "framer-motion";
import { Layout } from "@/components/layout";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Link } from "wouter";

export default function Unsubscribed() {
  const search = useSearch();
  const token = new URLSearchParams(search).get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error" | "invalid">(
    token ? "loading" : "invalid"
  );

  useEffect(() => {
    if (!token) return;
    fetch(`/api/unsubscribe?token=${encodeURIComponent(token)}`, { method: "POST" })
      .then((r) => {
        if (r.ok) setStatus("success");
        else setStatus("error");
      })
      .catch(() => setStatus("error"));
  }, [token]);

  return (
    <Layout>
      <div className="flex-1 flex items-center justify-center min-h-[60vh] px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full text-center space-y-6"
        >
          {status === "loading" && (
            <>
              <Loader2 className="w-12 h-12 text-primary mx-auto animate-spin" />
              <p className="text-muted-foreground">Unsubscribing you...</p>
            </>
          )}

          {status === "success" && (
            <>
              <CheckCircle2 className="w-14 h-14 text-primary mx-auto" />
              <h1 className="text-2xl font-bold">You're unsubscribed.</h1>
              <p className="text-muted-foreground leading-relaxed">
                You won't receive any more emails from Job Search Wrapped.
                Your data is still saved — if you change your mind, just re-save
                your Wrapped with your email.
              </p>
              <Link href="/" className="text-primary hover:underline text-sm font-semibold">
                Back to home →
              </Link>
            </>
          )}

          {status === "error" && (
            <>
              <XCircle className="w-14 h-14 text-destructive mx-auto" />
              <h1 className="text-2xl font-bold">Something went wrong.</h1>
              <p className="text-muted-foreground">
                We couldn't process your unsubscribe request. The link may have already
                been used. If you keep seeing this, contact us.
              </p>
              <Link href="/" className="text-primary hover:underline text-sm font-semibold">
                Back to home →
              </Link>
            </>
          )}

          {status === "invalid" && (
            <>
              <XCircle className="w-14 h-14 text-muted-foreground mx-auto" />
              <h1 className="text-2xl font-bold">Invalid link.</h1>
              <p className="text-muted-foreground">
                This unsubscribe link is missing a token. Please use the link in your email.
              </p>
              <Link href="/" className="text-primary hover:underline text-sm font-semibold">
                Back to home →
              </Link>
            </>
          )}
        </motion.div>
      </div>
    </Layout>
  );
}
