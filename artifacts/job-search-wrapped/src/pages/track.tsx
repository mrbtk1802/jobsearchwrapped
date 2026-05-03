import { useState, useRef } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useApplications, ApplicationStatus, Application } from "@/hooks/use-applications";
import { useMood, MoodLevel } from "@/hooks/use-mood";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Calendar, Building2, Briefcase, Play, Box, Upload, Download, AlertCircle, CheckCircle2, X } from "lucide-react";

const MOOD_EMOJIS: Record<number, string> = { 1: "😭", 2: "😤", 3: "😐", 4: "💪", 5: "🚀" };
const MOOD_LABELS: Record<number, string> = { 1: "Rough", 2: "Frustrated", 3: "Okay", 4: "Motivated", 5: "On Fire" };

const VALID_STATUSES: ApplicationStatus[] = [
  "Applied", "Phone Screen", "Technical", "Final Round", "Offer", "Rejected", "Ghosted"
];

function normalizeStatus(raw: string): ApplicationStatus {
  const cleaned = raw.trim().toLowerCase();
  const map: Record<string, ApplicationStatus> = {
    "applied": "Applied",
    "apply": "Applied",
    "sent": "Applied",
    "submitted": "Applied",
    "phone screen": "Phone Screen",
    "phone": "Phone Screen",
    "screen": "Phone Screen",
    "phone interview": "Phone Screen",
    "recruiter screen": "Phone Screen",
    "technical": "Technical",
    "technical interview": "Technical",
    "tech screen": "Technical",
    "coding": "Technical",
    "take home": "Technical",
    "final round": "Final Round",
    "final": "Final Round",
    "onsite": "Final Round",
    "on-site": "Final Round",
    "offer": "Offer",
    "accepted": "Offer",
    "hired": "Offer",
    "rejected": "Rejected",
    "rejection": "Rejected",
    "declined": "Rejected",
    "no": "Rejected",
    "ghosted": "Ghosted",
    "ghost": "Ghosted",
    "no response": "Ghosted",
    "no reply": "Ghosted",
    "silence": "Ghosted",
  };
  return map[cleaned] ?? "Applied";
}

function parseCSV(text: string): Omit<Application, "id">[] {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map(h => h.trim().toLowerCase().replace(/['"]/g, ""));

  const colIndex = (names: string[]) => {
    for (const name of names) {
      const idx = headers.indexOf(name);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const companyCol = colIndex(["company", "company name", "employer", "organization"]);
  const roleCol = colIndex(["role", "position", "title", "job title", "job"]);
  const dateCol = colIndex(["date applied", "date", "applied date", "applied on", "applied"]);
  const statusCol = colIndex(["status", "stage", "current status"]);
  const notesCol = colIndex(["notes", "note", "comments", "comment"]);

  const results: Omit<Application, "id">[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;

    // Handle quoted fields with commas inside
    const cols: string[] = [];
    let inQuote = false;
    let current = "";
    for (const ch of line) {
      if (ch === '"') { inQuote = !inQuote; continue; }
      if (ch === "," && !inQuote) { cols.push(current.trim()); current = ""; continue; }
      current += ch;
    }
    cols.push(current.trim());

    const company = companyCol >= 0 ? cols[companyCol] ?? "" : "";
    const role = roleCol >= 0 ? cols[roleCol] ?? "" : "";
    const rawDate = dateCol >= 0 ? cols[dateCol] ?? "" : "";
    const rawStatus = statusCol >= 0 ? cols[statusCol] ?? "Applied" : "Applied";

    if (!company && !role) continue;

    // Try to normalize date to YYYY-MM-DD
    let dateApplied = new Date().toISOString().split("T")[0];
    if (rawDate) {
      const parsed = new Date(rawDate);
      if (!isNaN(parsed.getTime())) {
        dateApplied = parsed.toISOString().split("T")[0];
      }
    }

    results.push({
      company: company || "Unknown",
      role: role || "Unknown",
      dateApplied,
      status: normalizeStatus(rawStatus),
      notes: notesCol >= 0 ? cols[notesCol] ?? "" : "",
    });
  }

  return results;
}

function exportToCSV(applications: Application[]) {
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = "Company,Role,Date Applied,Status,Notes";
  const rows = applications.map(a =>
    [escape(a.company), escape(a.role), escape(a.dateApplied), escape(a.status), escape(a.notes ?? "")].join(",")
  );
  const csv = [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const date = new Date().toISOString().split("T")[0];
  a.download = `job-search-wrapped-${date}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadTemplate() {
  const csv = [
    "Company,Role,Date Applied,Status,Notes",
    "Acme Corp,Frontend Engineer,2024-01-15,Applied,Referral from LinkedIn",
    "Globex,Senior Designer,2024-01-20,Phone Screen,",
    "Initech,Product Manager,2024-01-22,Rejected,",
    "Umbrella,Data Scientist,2024-01-25,Ghosted,Never heard back",
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "job-search-wrapped-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function Track() {
  const { applications, addApplication, deleteApplication, bulkAddApplications } = useApplications();
  const { moods, addMood, hasThisWeekMood } = useMood();
  const { toast } = useToast();

  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [dateApplied, setDateApplied] = useState(new Date().toISOString().split("T")[0]);
  const [status, setStatus] = useState<ApplicationStatus>("Applied");
  const [notes, setNotes] = useState("");

  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importPreview, setImportPreview] = useState<Omit<Application, "id">[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !role || !dateApplied) {
      toast({ title: "Error", description: "Please fill out required fields.", variant: "destructive" });
      return;
    }
    addApplication({ company, role, dateApplied, status, notes });
    toast({ title: "Saved", description: "Application added." });
    setCompany("");
    setRole("");
    setStatus("Applied");
    setNotes("");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith(".csv")) {
      toast({ title: "Wrong file type", description: "Please upload a .csv file.", variant: "destructive" });
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      try {
        const parsed = parseCSV(text);
        const errors: string[] = [];
        if (parsed.length === 0) {
          errors.push("No valid rows found. Make sure the file has a header row and at least one data row.");
        }
        setImportErrors(errors);
        setImportPreview(parsed);
        setImportDialogOpen(true);
      } catch {
        toast({ title: "Parse error", description: "Could not read the CSV. Try the template.", variant: "destructive" });
      }
    };
    reader.readAsText(file);
    // Reset so the same file can be re-uploaded if needed
    e.target.value = "";
  };

  const handleConfirmImport = () => {
    bulkAddApplications(importPreview);
    toast({
      title: `Imported ${importPreview.length} application${importPreview.length !== 1 ? "s" : ""}`,
      description: "Your job log has been updated.",
    });
    setImportDialogOpen(false);
    setImportPreview([]);
  };

  const statusColors: Record<ApplicationStatus, string> = {
    "Applied": "bg-blue-500/10 text-blue-500 border-blue-500/20",
    "Phone Screen": "bg-purple-500/10 text-purple-500 border-purple-500/20",
    "Technical": "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    "Final Round": "bg-orange-500/10 text-orange-500 border-orange-500/20",
    "Offer": "bg-primary/10 text-primary border-primary/20",
    "Rejected": "bg-destructive/10 text-destructive border-destructive/20",
    "Ghosted": "bg-muted text-muted-foreground border-border",
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 max-w-6xl">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight mb-2" data-testid="text-track-title">Your Job Log</h1>
            <p className="text-muted-foreground" data-testid="text-track-subtitle">
              Log your applications to generate your Wrapped. Stored locally on your device.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {applications.length > 0 && (
              <Button
                size="lg"
                variant="outline"
                className="gap-2"
                onClick={() => {
                  exportToCSV(applications);
                  toast({ title: "Exported", description: `${applications.length} application${applications.length !== 1 ? "s" : ""} saved to CSV.` });
                }}
                data-testid="button-export-csv"
              >
                <Download className="w-4 h-4" /> Export CSV
              </Button>
            )}
          <Button
            size="lg"
            className="font-bold group"
            disabled={applications.length < 3}
            asChild={applications.length >= 3}
            data-testid="button-generate-wrapped"
          >
            {applications.length >= 3 ? (
              <Link href="/wrapped" className="flex items-center gap-2">
                <Play className="w-4 h-4 fill-current group-hover:text-black transition-colors" />
                Generate My Wrapped
              </Link>
            ) : (
              <span className="flex items-center gap-2">
                <Box className="w-4 h-4" />
                Add {3 - applications.length} more to unlock
              </span>
            )}
          </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-[1fr_2fr] gap-8">
          {/* Left: Form + Import */}
          <div className="space-y-4">
            {/* CSV Import card */}
            <Card className="border-border/50 bg-card/30">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">Bulk Import from CSV</p>
                  <button
                    onClick={downloadTemplate}
                    className="text-xs text-primary hover:underline flex items-center gap-1"
                    data-testid="button-download-template"
                  >
                    <Download className="w-3 h-3" /> Download template
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Works with Google Sheets, Excel, or the template above. Columns: Company, Role, Date Applied, Status, Notes.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={handleFileChange}
                  data-testid="input-csv-file"
                />
                <Button
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="button-import-csv"
                >
                  <Upload className="w-4 h-4" /> Upload CSV
                </Button>
              </CardContent>
            </Card>

            {/* Weekly mood check-in */}
            <Card className="border-border/50 bg-card/30">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold">Weekly Mood Check-in</p>
                  {hasThisWeekMood && (
                    <span className="text-xs text-primary font-medium">✓ Logged this week</span>
                  )}
                </div>
                {hasThisWeekMood ? (
                  <div className="text-center py-2">
                    <div className="text-3xl">
                      {MOOD_EMOJIS[moods[moods.length - 1]?.mood ?? 3]}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {MOOD_LABELS[moods[moods.length - 1]?.mood ?? 3]} — shows up in your Wrapped timeline
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-muted-foreground">
                      How are you feeling about the search this week?
                    </p>
                    <div className="flex justify-between">
                      {([1, 2, 3, 4, 5] as MoodLevel[]).map((level) => (
                        <button
                          key={level}
                          onClick={() => {
                            addMood(level);
                            toast({ title: "Mood logged", description: `${MOOD_EMOJIS[level]} ${MOOD_LABELS[level]} — showing up in your Wrapped.` });
                          }}
                          className="text-2xl hover:scale-125 transition-transform p-1 rounded-lg hover:bg-white/5"
                          title={MOOD_LABELS[level]}
                        >
                          {MOOD_EMOJIS[level]}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Manual entry form */}
            <Card className="h-fit sticky top-24 border-border/50 bg-card/50 backdrop-blur">
              <CardContent className="p-6">
                <p className="text-sm font-semibold mb-4 text-muted-foreground uppercase tracking-wide">Add manually</p>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="company">Company</Label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                      <Input
                        id="company"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        className="pl-9"
                        placeholder="e.g. Acme Corp"
                        data-testid="input-company"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <div className="relative">
                      <Briefcase className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                      <Input
                        id="role"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="pl-9"
                        placeholder="e.g. Senior Frontend Engineer"
                        data-testid="input-role"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="date">Date Applied</Label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
                      <Input
                        id="date"
                        type="date"
                        value={dateApplied}
                        onChange={(e) => setDateApplied(e.target.value)}
                        className="pl-9"
                        data-testid="input-date"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select value={status} onValueChange={(v) => setStatus(v as ApplicationStatus)}>
                      <SelectTrigger id="status" data-testid="select-status">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        {VALID_STATUSES.map(s => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes (Optional)</Label>
                    <Textarea
                      id="notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ghosted after the 4th round..."
                      className="resize-none"
                      data-testid="input-notes"
                    />
                  </div>

                  <Button type="submit" className="w-full font-bold" data-testid="button-add-application">
                    <Plus className="w-4 h-4 mr-2" /> Add Log
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Right: Application list */}
          <div className="space-y-4">
            {applications.length === 0 ? (
              <div
                className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-border rounded-xl bg-card/10"
                data-testid="empty-state-applications"
              >
                <Box className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="text-xl font-bold text-foreground">No applications logged</h3>
                <p className="text-muted-foreground mt-2 max-w-sm">
                  Add them manually or upload a CSV from Google Sheets or Excel.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {applications.slice().reverse().map((app, index) => (
                  <motion.div
                    key={app.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: Math.min(index * 0.04, 0.3) }}
                  >
                    <Card
                      className="bg-card/50 hover:bg-card border-border/50 transition-colors group"
                      data-testid={`card-application-${app.id}`}
                    >
                      <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-lg leading-none" data-testid={`text-company-${app.id}`}>
                              {app.company}
                            </h3>
                            <span
                              className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${statusColors[app.status]}`}
                              data-testid={`badge-status-${app.id}`}
                            >
                              {app.status}
                            </span>
                          </div>
                          <div className="text-sm text-muted-foreground flex items-center gap-4 flex-wrap">
                            <span data-testid={`text-role-${app.id}`}>{app.role}</span>
                            <span className="flex items-center gap-1 text-xs" data-testid={`text-date-${app.id}`}>
                              <Calendar className="w-3 h-3" /> {new Date(app.dateApplied).toLocaleDateString()}
                            </span>
                          </div>
                          {app.notes && (
                            <p className="text-sm mt-2 text-foreground/80 line-clamp-2" data-testid={`text-notes-${app.id}`}>
                              {app.notes}
                            </p>
                          )}
                        </div>

                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                          onClick={() => deleteApplication(app.id)}
                          data-testid={`button-delete-${app.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CSV Import Preview Dialog */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col dark" data-testid="dialog-import-preview">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {importErrors.length > 0 ? (
                <AlertCircle className="w-5 h-5 text-destructive" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-primary" />
              )}
              {importErrors.length > 0 ? "Import issue" : `Preview — ${importPreview.length} application${importPreview.length !== 1 ? "s" : ""} found`}
            </DialogTitle>
            <DialogDescription>
              {importErrors.length > 0
                ? importErrors[0]
                : "Review the entries below before importing. Status values have been auto-mapped."}
            </DialogDescription>
          </DialogHeader>

          {importPreview.length > 0 && (
            <div className="overflow-y-auto flex-1 space-y-2 pr-1">
              <AnimatePresence>
                {importPreview.map((app, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-card border border-border/50 text-sm"
                    data-testid={`import-preview-row-${i}`}
                  >
                    <div className="flex-1 min-w-0">
                      <span className="font-semibold truncate block">{app.company}</span>
                      <span className="text-muted-foreground truncate block">{app.role}</span>
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <div className={`px-2 py-0.5 text-xs font-semibold rounded-full border inline-block ${
                        {
                          "Applied": "bg-blue-500/10 text-blue-500 border-blue-500/20",
                          "Phone Screen": "bg-purple-500/10 text-purple-500 border-purple-500/20",
                          "Technical": "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
                          "Final Round": "bg-orange-500/10 text-orange-500 border-orange-500/20",
                          "Offer": "bg-primary/10 text-primary border-primary/20",
                          "Rejected": "bg-destructive/10 text-destructive border-destructive/20",
                          "Ghosted": "bg-muted text-muted-foreground border-border",
                        }[app.status]
                      }`}>
                        {app.status}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(app.dateApplied).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      onClick={() => setImportPreview(prev => prev.filter((_, idx) => idx !== i))}
                      className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
                      data-testid={`button-remove-preview-row-${i}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button variant="outline" onClick={() => setImportDialogOpen(false)} data-testid="button-cancel-import">
              Cancel
            </Button>
            <Button
              onClick={handleConfirmImport}
              disabled={importPreview.length === 0}
              className="font-bold"
              data-testid="button-confirm-import"
            >
              Import {importPreview.length} application{importPreview.length !== 1 ? "s" : ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
