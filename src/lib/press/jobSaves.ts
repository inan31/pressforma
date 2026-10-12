// Saved job cost sheets ("save quotation" from the Job calculator).
// Stored in the cloud against the signed-in user.

import { supabase } from "@/integrations/supabase/client";
import { trashAction } from "@/lib/recycleBin";
import { normalizeSegment, type SegmentState } from "./segment";

export type JobStage = "draft" | "final";

export type SavedJob = {
  id: string;
  jobName: string;
  customer: string;
  copies: string;
  segments: SegmentState[];
  grandTotal: number;
  status: JobStage;
  createdByEmail: string;
  createdAt: string;
  updatedAt: string;
};

type Row = {
  id: string;
  job_name: string | null;
  customer: string | null;
  copies: string | null;
  segments: unknown;
  grand_total: number | string | null;
  status?: string | null;
  created_by_email?: string | null;
  created_at: string;
  updated_at: string;
};

function toSaved(r: Row): SavedJob {
  return {
    id: r.id,
    jobName: r.job_name ?? "",
    customer: r.customer ?? "",
    copies: r.copies ?? "",
    segments: Array.isArray(r.segments) ? (r.segments as SegmentState[]).map(normalizeSegment) : [],
    grandTotal: Number(r.grand_total ?? 0),
    status: r.status === "final" ? "final" : "draft",
    createdByEmail: r.created_by_email ?? "",
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function listJobSaves(
  query?: string,
  status?: JobStage | "all",
): Promise<SavedJob[]> {
  let req = supabase
    .from("job_quotations")
    .select("*").is("deleted_at", null)
    .order("updated_at", { ascending: false });

  if (status && status !== "all") req = req.eq("status", status);

  const q = (query ?? "").trim();
  if (q) req = req.or(`job_name.ilike.%${q}%,customer.ilike.%${q}%`);

  const { data, error } = await req;
  if (error) throw error;
  return (data as Row[]).map(toSaved);
}

export async function loadJobSave(id: string): Promise<SavedJob | null> {
  const { data, error } = await supabase
    .from("job_quotations")
    .select("*").is("deleted_at", null)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? toSaved(data as Row) : null;
}

export type JobSaveInput = {
  id?: string;
  jobName: string;
  customer: string;
  copies: string;
  segments: SegmentState[];
  grandTotal: number;
  status?: JobStage;
};

export async function saveJob(input: JobSaveInput): Promise<SavedJob> {
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) throw new Error("Not signed in");

  const payload = {
    user_id: userId,
    job_name: input.jobName,
    customer: input.customer,
    copies: input.copies,
    segments: input.segments as unknown as never,
    grand_total: input.grandTotal,
    status: input.status ?? "draft",
  };

  if (input.id) {
    const { data, error } = await supabase
      .from("job_quotations")
      .update(payload)
      .eq("id", input.id).is("deleted_at", null)
      .select()
      .maybeSingle();
    if (error) throw error;
    if (data) return toSaved(data as Row);
  }

  const { data, error } = await supabase
    .from("job_quotations")
    .insert(payload)
    .select()
    .single();
  if (error) throw error;
  return toSaved(data as Row);
}

export async function deleteJobSave(id: string): Promise<boolean> {
  await trashAction("job", "trash", id);
  return true;
}
