import { useState, useEffect, useCallback } from "react";

export type ApplicationStatus = 'Applied' | 'Phone Screen' | 'Technical' | 'Final Round' | 'Offer' | 'Rejected' | 'Ghosted';

export interface Application {
  id: string;
  company: string;
  role: string;
  dateApplied: string;
  status: ApplicationStatus;
  notes?: string;
}

export function useApplications() {
  const [applications, setApplications] = useState<Application[]>(() => {
    try {
      const stored = localStorage.getItem("jsw_applications");
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("jsw_applications", JSON.stringify(applications));
  }, [applications]);

  const addApplication = useCallback((app: Omit<Application, "id">) => {
    const newApp = { ...app, id: crypto.randomUUID() };
    setApplications(prev => [...prev, newApp]);
  }, []);

  const updateApplication = useCallback((id: string, updates: Partial<Application>) => {
    setApplications(prev => prev.map(app => app.id === id ? { ...app, ...updates } : app));
  }, []);

  const deleteApplication = useCallback((id: string) => {
    setApplications(prev => prev.filter(app => app.id !== id));
  }, []);

  const bulkAddApplications = useCallback((apps: Omit<Application, "id">[]) => {
    const newApps = apps.map(app => ({ ...app, id: crypto.randomUUID() }));
    setApplications(prev => [...prev, ...newApps]);
  }, []);

  return { applications, addApplication, updateApplication, deleteApplication, bulkAddApplications };
}
