import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { LeadStatus, LeadSource } from "@shared/schema";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number): string {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M DH`;
  if (value >= 1000) return `${(value / 1000).toFixed(0)}K DH`;
  return `${value.toLocaleString()} DH`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatRelative(iso: string): string {
  const now = Date.now();
  const then = new Date(iso).getTime();
  const diff = now - then;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return formatDate(iso);
}

const STATUS_MAP: Record<
  LeadStatus,
  { label: string; color: string; bg: string; dot: string }
> = {
  new: { label: "New", color: "text-blue-400", bg: "bg-blue-500/15", dot: "bg-blue-400" },
  contacted: { label: "Contacted", color: "text-purple-400", bg: "bg-purple-500/15", dot: "bg-purple-400" },
  qualified: { label: "Qualified", color: "text-cyan-400", bg: "bg-cyan-500/15", dot: "bg-cyan-400" },
  proposal: { label: "Proposal", color: "text-amber-400", bg: "bg-amber-500/15", dot: "bg-amber-400" },
  negotiation: { label: "Negotiation", color: "text-orange-400", bg: "bg-orange-500/15", dot: "bg-orange-400" },
  closed_won: { label: "Closed Won", color: "text-emerald-400", bg: "bg-emerald-500/15", dot: "bg-emerald-400" },
  closed_lost: { label: "Closed Lost", color: "text-red-400", bg: "bg-red-500/15", dot: "bg-red-400" },
};

const STATUS_FALLBACK = { label: "Unknown", color: "text-muted-foreground", bg: "bg-muted/30", dot: "bg-muted-foreground" };

export const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; dot: string }> & typeof STATUS_MAP = new Proxy(STATUS_MAP as any, {
  get(target, prop: string) {
    return target[prop] ?? STATUS_FALLBACK;
  },
});

const SOURCE_MAP: Record<LeadSource, { label: string; color: string }> = {
  website: { label: "Website", color: "text-blue-400" },
  referral: { label: "Referral", color: "text-emerald-400" },
  linkedin: { label: "LinkedIn", color: "text-cyan-400" },
  cold_email: { label: "Cold Email", color: "text-purple-400" },
  phone_call: { label: "Phone Call", color: "text-amber-400" },
  event: { label: "Event", color: "text-orange-400" },
  other: { label: "Other", color: "text-muted-foreground" },
};

const SOURCE_FALLBACK = { label: "Other", color: "text-muted-foreground" };

export const SOURCE_CONFIG: Record<string, { label: string; color: string }> & typeof SOURCE_MAP = new Proxy(SOURCE_MAP as any, {
  get(target, prop: string) {
    return target[prop] ?? SOURCE_FALLBACK;
  },
});

export function getScoreColor(score: number): string {
  if (score >= 80) return "text-emerald-400";
  if (score >= 60) return "text-amber-400";
  if (score >= 40) return "text-orange-400";
  return "text-red-400";
}

export function getScoreBg(score: number): string {
  if (score >= 80) return "bg-emerald-500";
  if (score >= 60) return "bg-amber-500";
  if (score >= 40) return "bg-orange-500";
  return "bg-red-500";
}
