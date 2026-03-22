import { z } from "zod";

export const LEAD_STATUSES = [
  "new",
  "contacted",
  "qualified",
  "proposal",
  "negotiation",
  "closed_won",
  "closed_lost",
] as const;

export const LEAD_SOURCES = [
  "website",
  "referral",
  "linkedin",
  "cold_email",
  "phone_call",
  "event",
  "other",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const insertLeadSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email required"),
  phone: z.string().optional().default(""),
  company: z.string().optional().default(""),
  status: z.enum(LEAD_STATUSES).default("new"),
  source: z.enum(LEAD_SOURCES).default("website"),
  value: z.number().min(0).default(0),
  score: z.number().min(0).max(100).default(50),
  notes: z.string().optional().default(""),
  closingScript: z.string().optional().default(""),
});

export const updateStatusSchema = z.object({
  status: z.enum(LEAD_STATUSES),
});

export type InsertLead = z.infer<typeof insertLeadSchema>;

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  status: LeadStatus;
  source: LeadSource;
  value: number;
  score: number;
  notes: string;
  closingScript: string;
  closingScripts?: {
    fr?: { label: string; tone: string; sections: Record<string, string>; fullScript: string };
    en?: { label: string; tone: string; sections: Record<string, string>; fullScript: string };
    darija?: { label: string; tone: string; sections: Record<string, string>; fullScript: string };
  } | null;
  contactName?: string;
  contactWhatsApp?: string;
  isAuditLead?: boolean;
  claimedBy?: number | null;
  claimerName?: string | null;
  claimedAt?: string | null;
  isRotting?: boolean;
  packageName?: string | null;
  packageId?: number | null;
  setupFee?: number;
  monthlyFee?: number;
  dealValue?: number;
  closerId?: number | null;
  closerName?: string | null;
  supportManagerId?: number | null;
  supportManagerName?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: number;
  leadId: string;
  message: string;
  businessName: string;
  leaksPerDay: number;
  contactWhatsApp: string;
  isRead: boolean;
  createdAt: string;
}

export interface Activity {
  id: string;
  leadId: string;
  leadName: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface DashboardStats {
  totalLeads: number;
  hotLeads: number;
  totalValue: number;
  closedWonValue: number;
  conversionRate: number;
  leadsByStatus: Record<LeadStatus, number>;
  leadsBySource: Record<string, number>;
  recentActivities: Activity[];
}
