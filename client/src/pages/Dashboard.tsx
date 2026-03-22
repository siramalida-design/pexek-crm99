import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Users,
  Flame,
  DollarSign,
  TrendingUp,
  Plus,
  Activity,
  ChevronRight,
  BadgeDollarSign,
  Copy,
  Link2,
  TrendingDown,
  Wallet,
  LineChart,
  CheckCircle,
  Clock,
  CreditCard,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardStats, Lead } from "@shared/schema";
import { AddLeadModal } from "@/components/AddLeadModal";
import { LeadDetailModal } from "@/components/LeadDetailModal";

import {
  formatCurrency,
  formatRelative,
  STATUS_CONFIG,
  getScoreColor,
  cn,
} from "@/lib/utils";
import { Link } from "wouter";

const currentUser = (() => {
  try { return JSON.parse(localStorage.getItem("pexek_user") || "null"); } catch { return null; }
})();
const isAdmin = !!(currentUser?.is_admin === 1 || currentUser?.is_admin === true || currentUser?.role === "admin");

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  iconColor,
  isLoading,
  neonGreen,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  sub?: string;
  iconColor: string;
  isLoading: boolean;
  neonGreen?: boolean;
}) {
  return (
    <Card
      className={`bg-card border-card-border${neonGreen ? " border-green-400/40 shadow-[0_0_16px_2px_rgba(74,222,128,0.18)]" : ""}`}
      data-testid={`card-stat-${label.toLowerCase().replace(/ /g, "-")}`}
    >
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
            {isLoading ? (
              <Skeleton className="h-8 w-24 mt-1" />
            ) : (
              <p
                className="text-3xl font-bold mt-1"
                style={
                  neonGreen
                    ? {
                        color: "#4ade80",
                        textShadow: "0 0 10px rgba(74,222,128,0.8), 0 0 20px rgba(74,222,128,0.5), 0 0 35px rgba(74,222,128,0.3)",
                      }
                    : undefined
                }
              >
                {value}
              </p>
            )}
            {sub && !isLoading && (
              <p className="text-xs text-muted-foreground mt-1">{sub}</p>
            )}
          </div>
          <div className={`p-2.5 rounded-md ${neonGreen ? "bg-green-400/15 text-green-400" : iconColor}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SourceBadge({ lead }: { lead: Lead }) {
  if (lead.isAuditLead) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/15 text-emerald-400" data-testid={`badge-source-audit-${lead.id}`}>
        🌐 Public Audit
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground" data-testid={`badge-source-manual-${lead.id}`}>
      ✋ Manual
    </span>
  );
}

function LiveAuditFeed({ onLeadClick }: { onLeadClick: (id: string) => void }) {
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const { data: auditLeads = [], isLoading, refetch } = useQuery<Lead[]>({
    queryKey: ["/api/leads/audit"],
    refetchInterval: 30000,
  });

  const claimLead = async (leadId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setClaimingId(leadId);
    try {
      const res = await fetch(`/api/leads/${leadId}/claim`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("pexek_token")}` },
      });
      const data = await res.json();
      if (res.ok) {
        setTimeout(() => refetch(), 500);
      } else {
        console.warn("Claim failed:", data.error);
      }
    } catch (e) {
      console.error("Claim error:", e);
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <Card className="bg-card border-card-border" data-testid="card-live-audit-feed">
      <CardHeader className="px-5 py-4 border-b border-card-border flex flex-row items-center justify-between gap-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
          🌐 Live Audit Feed
        </CardTitle>
        <Link href="/leads">
          <Button variant="ghost" size="sm" className="text-xs h-7 gap-1" data-testid="link-view-audit-leads">
            View All <ChevronRight className="w-3 h-3" />
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[...Array(3)].map((_, i) => <Skeleton key={`skeleton-audit-${i}`} className="h-14 w-full" />)}
          </div>
        ) : auditLeads.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            <p className="text-2xl mb-2">🌐</p>
            <p>No audit submissions yet</p>
            <p className="text-xs mt-1 text-muted-foreground/60">Share your audit page to start capturing leads</p>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {auditLeads.map((lead) => {
              const niche = lead.notes?.match(/Niche: ([^\n]+)/)?.[1] ?? "";
              const city = lead.notes?.match(/Location: ([^\n,]+)/)?.[1]?.trim() ?? "";
              const leaks = lead.notes?.match(/Estimated Leaks\/Day: (\d+)/)?.[1] ?? null;
              const waNum = lead.contactWhatsApp?.replace(/\D/g, "") ?? "";
              const isHot = (lead.score ?? 0) >= 80;
              const isRotting = lead.isRotting;
              const isClaimed = !!lead.claimedBy;

              return (
                <div
                  key={`audit-${lead.id}`}
                  className={`relative flex items-start gap-3 px-4 py-3.5 hover:bg-muted/20 transition-colors ${isRotting ? "border-l-2 border-red-500/60" : isHot ? "border-l-2 border-primary/60" : ""}`}
                  data-testid={`row-audit-lead-${lead.id}`}
                >
                  <div className={`flex items-center justify-center w-9 h-9 rounded-full text-xs font-bold shrink-0 mt-0.5 ${isHot ? "bg-primary/20 text-primary" : "bg-emerald-500/15 text-emerald-400"}`}>
                    {(lead.name || "?").charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => onLeadClick(lead.id)}>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-sm font-semibold">{lead.name}</p>
                      {isHot && <span className="text-xs px-1.5 py-0.5 rounded bg-primary/15 text-primary font-medium">🔥 {lead.score}</span>}
                      {isRotting && <span className="text-xs px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 font-medium animate-pulse">🔴 URGENT</span>}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {[niche, city].filter(Boolean).join(" · ")}
                      {leaks ? <span className="ml-1.5 text-red-400 font-medium">⚠️ {leaks} leaks/day</span> : null}
                    </p>
                    <p className="text-xs text-muted-foreground/60 mt-0.5">{formatRelative(lead.createdAt)}</p>
                  </div>
                  <div className="flex flex-col gap-1.5 shrink-0 items-end">
                    {isClaimed ? (
                      <span className="text-xs px-2 py-1 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold" data-testid={`badge-reserved-${lead.id}`}>
                        ✅ Réservé pour {lead.claimerName || "Agent"}
                      </span>
                    ) : (
                      <button
                        onClick={(e) => claimLead(lead.id, e)}
                        disabled={claimingId === lead.id}
                        className={`text-xs px-2.5 py-1 rounded font-semibold transition-colors ${isHot ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-primary/15 text-primary border border-primary/30 hover:bg-primary/25"}`}
                        data-testid={`button-claim-${lead.id}`}
                      >
                        {claimingId === lead.id ? "⏳..." : "🎯 Claim"}
                      </button>
                    )}
                    {lead.contactWhatsApp && waNum && (
                      <a
                        href={`https://wa.me/${waNum}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs px-2 py-1 rounded bg-emerald-500/15 text-emerald-400 font-semibold hover:bg-emerald-500/25 transition-colors"
                        onClick={(e) => e.stopPropagation()}
                        data-testid={`button-wa-audit-${lead.id}`}
                      >
                        📱 WA
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface Commission { id: number; amount: number; status: "pending" | "paid"; leadId: string; createdAt: string; }

function CommissionBanner() {
  const { data: commissions = [] } = useQuery<Commission[]>({ queryKey: ["/api/commissions"] });
  const pending = commissions.filter((c) => c.status === "pending").reduce((s, c) => s + c.amount, 0);
  const paid = commissions.filter((c) => c.status === "paid").reduce((s, c) => s + c.amount, 0);
  return (
    <div className="flex flex-wrap gap-3 p-4 rounded-xl bg-emerald-500/8 border border-emerald-500/25" data-testid="section-commission-banner">
      <BadgeDollarSign className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
      <div className="flex flex-wrap gap-5 flex-1">
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wider">My Commission — Pending</p>
          <p className="text-lg font-bold text-emerald-400" data-testid="text-commission-pending">{formatCurrency(pending)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wider">Total Paid</p>
          <p className="text-lg font-bold text-foreground" data-testid="text-commission-paid">{formatCurrency(paid)}</p>
        </div>
      </div>
    </div>
  );
}

function PersonalAuditLinkCard() {
  const [copied, setCopied] = useState(false);
  const name = (currentUser?.name || "").replace(/\s+/g, "_");
  const link = `${window.location.origin}/audit.html?ref=${encodeURIComponent(name)}`;
  const copy = () => {
    navigator.clipboard.writeText(link).catch(() => {
      const ta = document.createElement("textarea"); ta.value = link; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
    });
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-blue-500/8 border border-blue-500/20" data-testid="section-personal-audit-link">
      <Link2 className="w-4 h-4 text-blue-400 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-blue-400 uppercase tracking-wider mb-0.5">🔗 Votre lien audit personnel</p>
        <p className="text-xs text-muted-foreground truncate font-mono" data-testid="text-personal-audit-link">{link}</p>
      </div>
      <button
        onClick={copy}
        className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 transition-colors font-semibold shrink-0"
        data-testid="button-copy-audit-link"
      >
        <Copy className="w-3 h-3" />
        {copied ? "✅ Copié !" : "Copier"}
      </button>
    </div>
  );
}

function fmtDH(n: number | null | undefined) {
  if (!n || n <= 0) return "0 DH";
  return new Intl.NumberFormat("fr-MA").format(Math.round(n)) + " DH";
}

export default function Dashboard() {
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<string | null>(null);

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/stats"],
  });

  const { data: pendingValidation = [], isLoading: pvLoading } = useQuery<any[]>({
    queryKey: ["/api/pending-validation"],
    enabled: isAdmin,
    refetchInterval: 30000,
  });

  const validateMutation = useMutation({
    mutationFn: async (leadId: string) => {
      const res = await apiRequest("POST", `/api/leads/${leadId}/validate`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pending-validation"] });
      queryClient.invalidateQueries({ queryKey: ["/api/commission-dashboard"] });
      toast({ title: "✅ Deal validé — commission confirmée aux membres" });
    },
    onError: () => toast({ title: "Erreur validation", variant: "destructive" }),
  });

  const payMutation = useMutation({
    mutationFn: async (dcId: number) => {
      const res = await apiRequest("POST", `/api/deal-commissions/${dcId}/pay`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pending-validation"] });
      queryClient.invalidateQueries({ queryKey: ["/api/commission-dashboard"] });
      toast({ title: "💸 Commission payée" });
    },
    onError: () => toast({ title: "Erreur paiement", variant: "destructive" }),
  });

  const { data: leads, isLoading: leadsLoading } = useQuery<Lead[]>({
    queryKey: ["/api/leads"],
  });

  const recentLeads = leads?.slice(0, 5) ?? [];

  return (
    <div className="flex flex-col h-full overflow-auto">
      <div className="px-6 py-5 border-b border-border flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Welcome back to PEXEK AI CRM</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setAddOpen(true)} data-testid="button-add-lead-dashboard">
            <Plus className="w-4 h-4 mr-2" />
            Add Lead
          </Button>
        )}
      </div>

      <div className="flex-1 p-6 space-y-6">
        {!isAdmin && <CommissionBanner />}
        {!isAdmin && <PersonalAuditLinkCard />}
        {isAdmin ? (
          /* Boss View — Agency Financial Intelligence */
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <LineChart className="w-3.5 h-3.5 text-primary" /> Intelligence Financière Agence
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                icon={DollarSign}
                label="Chiffre d'Affaires Brut"
                value={stats ? formatCurrency((stats as any).grossRevenue ?? 0) : "—"}
                sub="Setup + Abonnements closés"
                iconColor="bg-emerald-500/15 text-emerald-400"
                isLoading={statsLoading}
                neonGreen={!statsLoading && ((stats as any).grossRevenue ?? 0) > 50000}
              />
              <StatCard
                icon={TrendingDown}
                label="Charges Équipe"
                value={stats ? formatCurrency((stats as any).teamLiability ?? 0) : "—"}
                sub="Commissions à payer"
                iconColor="bg-red-500/15 text-red-400"
                isLoading={statsLoading}
              />
              <StatCard
                icon={Wallet}
                label="Bénéfice Net PEXEK"
                value={stats ? formatCurrency((stats as any).netProfit ?? 0) : "—"}
                sub="CA Brut − Charges"
                iconColor="bg-primary/15 text-primary"
                isLoading={statsLoading}
                neonGreen={!statsLoading && ((stats as any).netProfit ?? 0) > 30000}
              />
              <StatCard
                icon={TrendingUp}
                label="MRR Agence"
                value={stats ? formatCurrency((stats as any).agencyMRR ?? 0) : "—"}
                sub="Abonnements mensuels actifs"
                iconColor="bg-blue-500/15 text-blue-400"
                isLoading={statsLoading}
              />
            </div>
            {!statsLoading && (
              <div className="p-3 rounded-xl border border-primary/20 bg-primary/5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-primary" /> MRR Goal — 5 000 DH/mois
                  </span>
                  <span className="text-sm font-bold text-primary">{formatCurrency((stats as any).agencyMRR ?? 0)} / 5 000 DH</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-primary to-emerald-400 rounded-full transition-all duration-1000"
                    style={{ width: `${Math.min((((stats as any).agencyMRR ?? 0) / 5000) * 100, 100)}%` }} />
                </div>
                <p className="text-xs text-muted-foreground mt-1">{Math.round((((stats as any).agencyMRR ?? 0) / 5000) * 100)}% de l'objectif mensuel</p>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={Users}
              label="Mes Leads"
              value={stats?.totalLeads?.toString() ?? "—"}
              sub={`${stats?.leadsByStatus?.new ?? 0} nouveaux`}
              iconColor="bg-blue-500/15 text-blue-400"
              isLoading={statsLoading}
            />
            <StatCard
              icon={Flame}
              label="Hot Leads"
              value={stats?.hotLeads?.toString() ?? "—"}
              sub="Score ≥ 70"
              iconColor="bg-orange-500/15 text-orange-400"
              isLoading={statsLoading}
            />
            <StatCard
              icon={DollarSign}
              label="Valeur Pipeline"
              value={stats ? formatCurrency(stats.totalValue) : "—"}
              sub="Deals actifs"
              iconColor="bg-emerald-500/15 text-emerald-400"
              isLoading={statsLoading}
              neonGreen={!statsLoading && (stats?.totalValue ?? 0) > 50000}
            />
            <StatCard
              icon={TrendingUp}
              label="Taux Conversion"
              value={stats ? `${stats.conversionRate}%` : "—"}
              sub={`${stats ? formatCurrency(stats.closedWonValue) : "—"} closés`}
              iconColor="bg-primary/15 text-primary"
              isLoading={statsLoading}
            />
          </div>
        )}

        {/* ── PENDING VALIDATION SECTION (Admin only) ── */}
        {isAdmin && (
          <div className="space-y-3" data-testid="section-pending-validation">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-yellow-400" /> Deals Closés — Validation Commissions
              {pendingValidation.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-yellow-400/20 text-yellow-400 font-bold">{pendingValidation.length}</span>
              )}
            </p>
            {pvLoading ? (
              <Skeleton className="h-20 w-full" />
            ) : pendingValidation.length === 0 ? (
              <div className="p-4 rounded-xl border border-border/50 bg-muted/20 text-center text-sm text-muted-foreground">
                ✅ Aucun deal en attente de validation
              </div>
            ) : (
              <div className="space-y-2">
                {pendingValidation.map((lead: any) => {
                  const hasPending = lead.closer_status === "pending" || lead.support_status === "pending";
                  return (
                    <div key={lead.id} className={`p-4 rounded-xl border ${hasPending ? "border-yellow-400/25 bg-yellow-400/5" : "border-emerald-400/20 bg-emerald-400/5"}`} data-testid={`card-validation-${lead.id}`}>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div>
                          <p className="text-sm font-bold text-foreground">{lead.name}</p>
                          <p className="text-xs text-muted-foreground">{lead.package_name || "Package non assigné"} · {lead.setup_fee ? fmtDH(lead.setup_fee) + " setup" : ""}{lead.monthly_fee ? " + " + fmtDH(lead.monthly_fee) + "/mo" : ""}</p>
                        </div>
                        {hasPending && (
                          <Button size="sm" className="h-7 text-xs gap-1 shrink-0" onClick={() => validateMutation.mutate(String(lead.id))} disabled={validateMutation.isPending} data-testid={`btn-validate-${lead.id}`}>
                            <CheckCircle className="w-3 h-3" /> Valider
                          </Button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {lead.closer_name && (
                          <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-background/60 border border-primary/20 text-xs">
                            <span className="text-primary font-medium">🎯 {lead.closer_name}</span>
                            <span className="text-muted-foreground">{fmtDH(lead.closer_total)}</span>
                            {lead.closer_status === "pending" && <span className="text-yellow-400 font-semibold">🟡 Att.</span>}
                            {lead.closer_status === "validated" && (
                              <button onClick={() => lead.closer_dc_id && payMutation.mutate(lead.closer_dc_id)} disabled={payMutation.isPending} className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-400/20 text-blue-400 hover:bg-blue-400/30 font-semibold transition-colors" data-testid={`btn-pay-closer-${lead.id}`}>
                                <CreditCard className="w-3 h-3" /> Payer
                              </button>
                            )}
                            {lead.closer_status === "paid" && <span className="text-blue-400 font-semibold">🔵 Payé</span>}
                          </div>
                        )}
                        {lead.support_name && (
                          <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-background/60 border border-yellow-400/20 text-xs">
                            <span className="text-yellow-400 font-medium">🤝 {lead.support_name}</span>
                            <span className="text-muted-foreground">{fmtDH(lead.support_total)}</span>
                            {lead.support_status === "pending" && <span className="text-yellow-400 font-semibold">🟡 Att.</span>}
                            {lead.support_status === "validated" && (
                              <button onClick={() => lead.support_dc_id && payMutation.mutate(lead.support_dc_id)} disabled={payMutation.isPending} className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-400/20 text-blue-400 hover:bg-blue-400/30 font-semibold transition-colors" data-testid={`btn-pay-support-${lead.id}`}>
                                <CreditCard className="w-3 h-3" /> Payer
                              </button>
                            )}
                            {lead.support_status === "paid" && <span className="text-blue-400 font-semibold">🔵 Payé</span>}
                          </div>
                        )}
                        {!lead.closer_name && !lead.support_name && (
                          <span className="text-xs text-muted-foreground italic">Aucun membre assigné</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <Card className="bg-card border-card-border h-full">
              <CardHeader className="px-5 py-4 border-b border-card-border flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-sm font-semibold">Recent Leads</CardTitle>
                <Link href="/leads">
                  <Button variant="ghost" size="sm" className="text-xs h-7 gap-1" data-testid="link-view-all-leads">
                    View All <ChevronRight className="w-3 h-3" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="p-0">
                {leadsLoading ? (
                  <div className="p-4 space-y-3">
                    {[...Array(4)].map((_, i) => (
                      <Skeleton key={`skeleton-lead-${i}`} className="h-12 w-full" />
                    ))}
                  </div>
                ) : recentLeads.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground text-sm">
                    No leads yet. Add your first lead!
                  </div>
                ) : (
                  <div className="divide-y divide-border/50">
                    {recentLeads.map((lead, i) => (
                      <div
                        key={`lead-${lead.id || i}`}
                        className="flex items-center gap-4 px-5 py-3.5 hover-elevate cursor-pointer"
                        onClick={() => setSelectedLead(lead.id)}
                        data-testid={`row-lead-${lead.id}`}
                      >
                        <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/15 text-primary text-xs font-bold shrink-0">
                          {lead.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate">{lead.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{lead.company || lead.email}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <SourceBadge lead={lead} />
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${STATUS_CONFIG[lead.status].bg} ${STATUS_CONFIG[lead.status].color}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${STATUS_CONFIG[lead.status].dot}`} />
                            {STATUS_CONFIG[lead.status].label}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card className="bg-card border-card-border">
              <CardHeader className="px-5 py-4 border-b border-card-border">
                <CardTitle className="text-sm font-semibold">Pipeline by Status</CardTitle>
              </CardHeader>
              <CardContent className="px-5 py-4 space-y-2.5">
                {statsLoading ? (
                  [...Array(5)].map((_, i) => <Skeleton key={`skeleton-status-${i}`} className="h-7 w-full" />)
                ) : (
                  Object.entries(stats?.leadsByStatus ?? {})
                    .filter(([status]) => status && status in STATUS_CONFIG)
                    .map(([status, count]) => {
                    const cfg = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG];
                    const total = stats?.totalLeads ?? 1;
                    const pct = Math.round((count / total) * 100);
                    return (
                      <div key={`status-bar-${status}`} className="flex items-center gap-2.5">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${cfg?.dot}`} />
                        <span className="text-xs flex-1 truncate">{cfg?.label}</span>
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${cfg?.dot}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-foreground w-4 text-right">{count}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            <Card className="bg-card border-card-border">
              <CardHeader className="px-5 py-4 border-b border-card-border flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-sm font-semibold">Activity Feed</CardTitle>
                <Link href="/activity">
                  <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" data-testid="link-view-all-activity">
                    See All <ChevronRight className="w-3 h-3" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="px-5 py-3 space-y-3">
                {statsLoading ? (
                  [...Array(3)].map((_, i) => <Skeleton key={`skeleton-activity-${i}`} className="h-10 w-full" />)
                ) : (
                  (stats?.recentActivities ?? []).slice(0, 4).map((activity, i) => (
                    <div key={`activity-${activity.id || i}`} className="flex items-start gap-2.5">
                      <Activity className="w-3.5 h-3.5 mt-0.5 text-primary shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium leading-snug">
                          {activity.action} — <span className="text-muted-foreground">{activity.leadName}</span>
                        </p>
                        <p className="text-xs text-muted-foreground/70 mt-0.5">{formatRelative(activity.createdAt)}</p>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <LiveAuditFeed onLeadClick={(id) => setSelectedLead(id)} />
      </div>

      <AddLeadModal open={addOpen} onClose={() => setAddOpen(false)} />
      <LeadDetailModal leadId={selectedLead} onClose={() => setSelectedLead(null)} />
    </div>
  );
}
