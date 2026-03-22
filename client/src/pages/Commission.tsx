import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { DollarSign, TrendingUp, Trophy, Settings, FileDown, BarChart3, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

const currentUser = (() => {
  try { return JSON.parse(localStorage.getItem("pexek_user") || "null"); } catch { return null; }
})();
const isAdmin = !!(currentUser?.is_admin === 1 || currentUser?.is_admin === true || currentUser?.role === "admin");

function fmt(n: number | undefined | null) {
  if (!n || n <= 0) return "—";
  return new Intl.NumberFormat("fr-MA").format(Math.round(n)) + " DH";
}
function fmtN(n: number | undefined | null) {
  if (!n || n <= 0) return "0 DH";
  return new Intl.NumberFormat("fr-MA").format(Math.round(n)) + " DH";
}

function getPkgStyle(name: string | null | undefined) {
  if (!name) return null;
  const n = name.toLowerCase();
  if (n.includes("starter")) return { color: "text-blue-400", bg: "bg-blue-400/10 border-blue-400/25", dot: "bg-blue-400" };
  if (n.includes("business")) return { color: "text-emerald-400", bg: "bg-emerald-400/10 border-emerald-400/25", dot: "bg-emerald-400" };
  if (n.includes("enterprise")) return { color: "text-purple-400", bg: "bg-purple-400/10 border-purple-400/25", dot: "bg-purple-400" };
  return { color: "text-amber-400", bg: "bg-amber-400/10 border-amber-400/25", dot: "bg-amber-400" };
}

function getPkgChartColor(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("starter")) return "#60a5fa";
  if (n.includes("business")) return "#34d399";
  if (n.includes("enterprise")) return "#a78bfa";
  return "#fbbf24";
}

interface DealCommission {
  id: number; lead_id: string; user_id: number; lead_name: string; member_name?: string;
  setup_commission_pct: number; monthly_commission_pct: number;
  setup_amount: number; monthly_amount: number; total_amount: number;
  status: string; // 'pending'=waiting admin validation, 'validated'=approved, 'paid'=paid
  role?: string; // 'closer' | 'support'
  manual_override?: number;
  override_setup_amount?: number; override_monthly_amount?: number;
  package_name?: string; setup_fee?: number; monthly_fee?: number;
}

interface PkgAnalytic {
  package_name: string; total: number; closed: number; conversion_rate: number;
  revenue_setup: number; revenue_monthly: number; revenue_total: number;
  top_seller: { name: string; count: number } | null;
}

interface CommissionData {
  rates: { setupRate: number; monthlyRate: number };
  userRates: { setup: number; monthly: number; memberName: string; supportRate?: number };
  pipeline: { new: number; contacted: number; demo: number; negotiating: number; closed: number };
  pipelineValue: number; closedValue: number;
  projected: { setup: number; monthly: number; total: number; setupBase?: number; monthlyBase?: number };
  earned: { setup: number; monthly: number; total: number; fromDeals: number; support?: number; setupBase?: number; monthlyBase?: number };
  pending: { total: number; count: number };
  dealCommissions: DealCommission[];
  teamBreakdown: Array<{
    id: number; name: string; role: string; setup_commission_pct: number; monthly_commission_pct: number;
    support_commission_rate: number; avatar_color: string; leads: number; closed: number; revenue: number; earned: number;
  }>;
  totalLeads: number;
  hottestLead: { name: string; score: number; deal_value?: number } | null;
  mrr?: { value: number; commission: number };
  bossView?: { grossRevenue: number; teamLiability: number; netProfit: number; agencyMRR: number } | null;
}

export default function CommissionPage() {
  const { toast } = useToast();
  const [showRatesEditor, setShowRatesEditor] = useState(false);
  const [setupInput, setSetupInput] = useState("15");
  const [monthlyInput, setMonthlyInput] = useState("10");
  const [pdfFrom, setPdfFrom] = useState("");
  const [pdfTo, setPdfTo] = useState("");

  const downloadPDF = (all?: boolean) => {
    const params = new URLSearchParams();
    if (!all && pdfFrom) params.append("from", pdfFrom);
    if (!all && pdfTo) params.append("to", pdfTo);
    const token = localStorage.getItem("pexek_token") || "";
    window.open(`/api/export/pdf?${params.toString()}&token=${token}`, "_blank");
  };

  const { data, isLoading } = useQuery<CommissionData>({
    queryKey: ["/api/commission-dashboard"],
    refetchInterval: 60000,
  });

  const { data: pkgAnalytics } = useQuery<{ packages: PkgAnalytic[]; total: number }>({
    queryKey: ["/api/analytics/packages"],
    enabled: isAdmin,
  });

  const saveRatesMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", "/api/commission-rates", {
        setup_fee: parseFloat(setupInput),
        monthly_subscription: parseFloat(monthlyInput),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/commission-dashboard"] });
      setShowRatesEditor(false);
      toast({ title: "✅ Taux mis à jour" });
    },
    onError: () => toast({ title: "Erreur", variant: "destructive" }),
  });

  const payMutation = useMutation({
    mutationFn: async (dcId: number) => {
      const res = await apiRequest("POST", `/api/deal-commissions/${dcId}/pay`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/commission-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pending-validation"] });
      toast({ title: "💸 Commission marquée comme payée" });
    },
    onError: () => toast({ title: "Erreur paiement", variant: "destructive" }),
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
      </div>
    );
  }

  const setupRate = data?.userRates?.setup ?? data?.rates?.setupRate ?? 15;
  const monthlyRate = data?.userRates?.monthly ?? data?.rates?.monthlyRate ?? 10;
  const supportRate = data?.userRates?.supportRate ?? 5;
  const memberName = data?.userRates?.memberName ?? currentUser?.name ?? "";
  const maxEarned = Math.max(...(data?.teamBreakdown ?? []).map(m => m.revenue), 1);
  const maxProj = Math.max(data?.projected?.total ?? 0, data?.earned?.total ?? 0, 1);
  const mrrGoal = 5000;
  const agencyMRR = data?.bossView?.agencyMRR ?? data?.mrr?.value ?? 0;
  const mrrProgress = isAdmin
    ? Math.min((agencyMRR / mrrGoal) * 100, 100)
    : Math.min(((data?.mrr?.commission ?? 0) / mrrGoal) * 100, 100);

  return (
    <div className="p-4 md:p-6 space-y-6 overflow-y-auto h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-primary" />
            PEXEK Commission Ledger
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Taux personnalisés · Gains projetés et réalisés</p>
        </div>
        {isAdmin && (
          <Button variant="outline" size="sm" onClick={() => { setSetupInput(String(setupRate)); setMonthlyInput(String(monthlyRate)); setShowRatesEditor(true); }} data-testid="button-edit-rates" className="gap-1.5">
            <Settings className="w-3.5 h-3.5" /> Modifier les taux
          </Button>
        )}
      </div>

      {/* PDF Export — Admin only */}
      {isAdmin && (
        <Card className="bg-card border-card-border border-primary/15" data-testid="section-pdf-export">
          <CardContent className="p-5">
            <h4 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-4">
              <FileDown className="w-4 h-4 text-primary" />
              Export PDF — Rapport Leads
            </h4>
            <div className="flex items-end gap-3 flex-wrap">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">📅 Du</label>
                <input type="date" value={pdfFrom} onChange={e => setPdfFrom(e.target.value)}
                  className="bg-muted/30 border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:border-primary transition-colors"
                  data-testid="input-pdf-from" />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">📅 Au</label>
                <input type="date" value={pdfTo} onChange={e => setPdfTo(e.target.value)}
                  className="bg-muted/30 border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:border-primary transition-colors"
                  data-testid="input-pdf-to" />
              </div>
              <Button onClick={() => downloadPDF()} className="gap-1.5 whitespace-nowrap" data-testid="button-download-pdf">
                <FileDown className="w-3.5 h-3.5" /> Télécharger PDF
              </Button>
              <Button variant="outline" onClick={() => downloadPDF(true)} className="gap-1.5 whitespace-nowrap" data-testid="button-download-pdf-all">
                📋 Tous les Leads
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Rate Cards — Boss View for Admin, Personal Rates for Team */}
      {isAdmin && data?.bossView ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" data-testid="section-boss-financials">
          <Card className="bg-card border-card-border border-emerald-400/20 shadow-[0_0_12px_1px_rgba(0,229,160,0.08)]">
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">💰 CA Brut</p>
              <p className="text-2xl font-extrabold text-emerald-400 font-syne" data-testid="text-gross-revenue">{fmtN(data.bossView.grossRevenue)}</p>
              <p className="text-xs text-muted-foreground mt-1">Setup + Abonnements closés</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-card-border border-red-400/15">
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">📤 Charges Équipe</p>
              <p className="text-2xl font-extrabold text-red-400 font-syne" data-testid="text-team-liability">{fmtN(data.bossView.teamLiability)}</p>
              <p className="text-xs text-muted-foreground mt-1">Commissions à payer</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-card-border border-primary/20">
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">✅ Bénéfice Net</p>
              <p className="text-2xl font-extrabold text-primary font-syne" data-testid="text-net-profit">{fmtN(data.bossView.netProfit)}</p>
              <p className="text-xs text-muted-foreground mt-1">CA − Charges équipe</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-card-border border-blue-400/15">
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">📈 MRR Agence</p>
              <p className="text-2xl font-extrabold text-blue-400 font-syne" data-testid="text-agency-mrr">{fmtN(data.bossView.agencyMRR)}</p>
              <p className="text-xs text-muted-foreground mt-1">Abonnements actifs / mois</p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4" data-testid="section-rate-cards">
          <Card className="bg-card border-card-border border-emerald-400/20 shadow-[0_0_12px_1px_rgba(0,229,160,0.08)]">
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">💼 Setup Fee Commission</p>
              <p className="text-3xl font-extrabold text-primary font-syne" data-testid="text-setup-rate">{setupRate}%</p>
              <p className="text-xs text-muted-foreground mt-1">Taux personnalisé{memberName ? ` · ${memberName}` : ""}</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-card-border border-yellow-400/15">
            <CardContent className="p-5">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">🔄 Abonnement Mensuel</p>
              <p className="text-3xl font-extrabold text-yellow-400 font-syne" data-testid="text-monthly-rate">{monthlyRate}%</p>
              <p className="text-xs text-muted-foreground mt-1">Commission récurrente</p>
            </CardContent>
          </Card>
          {(data?.earned?.support ?? 0) > 0 && (
            <Card className="bg-card border-card-border border-yellow-400/15 col-span-2">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">🤝 Support Commission ({supportRate}% MRR)</p>
                <p className="text-xl font-extrabold text-yellow-400 font-syne" data-testid="text-support-commission">{fmtN(data?.earned?.support)}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Commission Account Manager sur abonnements</p>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Projected / Pending / Earned */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-card border-card-border">
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">🎯 Commission Projetée</p>
            <p className="text-xl font-extrabold text-primary font-syne" data-testid="text-projected-commission">{fmt(data?.projected?.total)}</p>
            <div className="mt-2 space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Setup {setupRate}%</span><span className="text-primary font-medium">{fmt(data?.projected?.setup)}</span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Mensuel {monthlyRate}%</span><span className="text-yellow-400 font-medium">{fmt(data?.projected?.monthly)}</span>
              </div>
            </div>
            <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all duration-1000" style={{ width: `${Math.min(((data?.projected?.total ?? 0) / maxProj) * 100, 100)}%` }} />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-card-border">
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">⏳ En Attente</p>
            <p className="text-xl font-extrabold text-yellow-400 font-syne" data-testid="text-pending-commission">{fmt(data?.pending?.total)}</p>
            <p className="text-xs text-muted-foreground mt-2">
              {data?.pending?.count ?? 0} deal{(data?.pending?.count ?? 0) !== 1 ? "s" : ""} closés non payés
            </p>
            <p className="text-xs text-muted-foreground mt-1">Setup + Mensuel consolidés</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-card-border">
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">✅ Commission Gagnée</p>
            <p className="text-xl font-extrabold text-yellow-400 font-syne" data-testid="text-earned-commission">{fmt(data?.earned?.total)}</p>
            <div className="mt-2 space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Setup {setupRate}%</span><span className="text-emerald-400 font-medium">{fmt(data?.earned?.setup)}</span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Mensuel {monthlyRate}%</span><span className="text-emerald-400 font-medium">{fmt(data?.earned?.monthly)}</span>
              </div>
            </div>
            <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-yellow-400 rounded-full transition-all duration-1000" style={{ width: `${Math.min(((data?.earned?.total ?? 0) / maxProj) * 100, 100)}%` }} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* MRR Progress Bar */}
      <Card className="bg-card border-card-border border-emerald-400/15" data-testid="section-mrr">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                {isAdmin ? "MRR Agence — Objectif 5 000 DH" : "MRR — Revenus Récurrents Mensuels"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isAdmin ? "Total abonnements mensuels actifs" : "Abonnements closés · Commission récurrente"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-lg font-extrabold text-emerald-400" data-testid="text-mrr-commission">
                {isAdmin ? fmtN(agencyMRR) : fmtN(data?.mrr?.commission)}
              </p>
              <p className="text-xs text-muted-foreground">sur {fmtN(mrrGoal)} objectif</p>
            </div>
          </div>
          <div className="h-3 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-1000"
              style={{ width: `${mrrProgress}%` }} />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-xs text-muted-foreground">{Math.round(mrrProgress)}% de l'objectif</span>
            <span className="text-xs text-muted-foreground">
              {isAdmin ? `${data?.pipeline?.closed ?? 0} clients actifs` : `Base MRR: ${fmtN(data?.mrr?.value)}`}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Pipeline + Mes Revenus */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="bg-card border-card-border">
          <CardHeader className="px-5 py-3 border-b border-card-border">
            <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">📊 Pipeline</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-1">
            {[
              { label: "🆕 New", value: data?.pipeline?.new ?? 0, color: "text-blue-400" },
              { label: "📞 Contacted", value: data?.pipeline?.contacted ?? 0, color: "text-yellow-400" },
              { label: "🎬 Demo", value: data?.pipeline?.demo ?? 0, color: "text-purple-400" },
              { label: "🤝 Négociation", value: data?.pipeline?.negotiating ?? 0, color: "text-orange-400" },
              { label: "✅ Closés", value: data?.pipeline?.closed ?? 0, color: "text-primary" },
            ].map(item => (
              <div key={item.label} className="flex justify-between items-center py-1.5 border-b border-border/30 last:border-0">
                <span className="text-xs text-muted-foreground">{item.label}</span>
                <span className={`text-xs font-bold ${item.color}`}>{item.value}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Mes Revenus — with formula breakdown */}
        <Card className="bg-card border-card-border">
          <CardHeader className="px-5 py-3 border-b border-card-border">
            <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">💰 Mes Revenus</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-0">
            <div className="py-2 border-b border-border/30">
              <p className="text-xs font-semibold text-muted-foreground mb-1">🔮 Pipeline Actif</p>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Setup base</span><span className="text-foreground">{fmtN(data?.projected?.setupBase)}</span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Mensuel base</span><span className="text-foreground">{fmtN(data?.projected?.monthlyBase)}</span>
              </div>
            </div>
            <div className="py-2 border-b border-border/30">
              <p className="text-xs font-semibold text-primary mb-1">📐 Formule Commission Setup</p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground font-mono">{fmtN(data?.projected?.setupBase)} × {setupRate}%</span>
                <span className="text-xs font-bold text-primary">{fmt(data?.projected?.setup)}</span>
              </div>
            </div>
            <div className="py-2 border-b border-border/30">
              <p className="text-xs font-semibold text-yellow-400 mb-1">📐 Formule Commission Mensuelle</p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground font-mono">{fmtN(data?.projected?.monthlyBase)} × {monthlyRate}%</span>
                <span className="text-xs font-bold text-yellow-400">{fmt(data?.projected?.monthly)}</span>
              </div>
            </div>
            {!isAdmin && (data?.pending as any)?.awaitingValidation > 0 && (
              <div className="py-2 border-b border-border/30 flex justify-between items-center">
                <span className="text-xs text-muted-foreground">🟡 Att. validation Admin</span>
                <span className="text-xs font-bold text-yellow-400">{fmtN((data?.pending as any)?.awaitingValidation)}</span>
              </div>
            )}
            <div className="py-2 border-b border-border/30 flex justify-between items-center">
              <span className="text-xs text-muted-foreground">🟢 Validé — Att. paiement</span>
              <span className="text-xs font-bold text-emerald-400">{fmtN(data?.pending?.total ?? 0)}</span>
            </div>
            <div className="pt-2 flex justify-between items-center">
              <span className="text-xs font-semibold text-foreground">🔵 Total payé</span>
              <span className="text-xs font-bold text-blue-400">{fmtN(data?.earned?.fromDeals ?? 0)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Deal Commissions — with package badge + formula + payment status */}
      {data?.dealCommissions && data.dealCommissions.length > 0 && (
        <Card className="bg-card border-card-border" id="dealCommissionsList" data-testid="section-deal-commissions">
          <CardHeader className="px-5 py-4 border-b border-card-border">
            <CardTitle className="text-sm font-semibold">📋 Détail des Deals</CardTitle>
          </CardHeader>
          <CardContent className="p-3 space-y-2">
            {data.dealCommissions.map(dc => {
              const pkg = getPkgStyle(dc.package_name);
              const sAmt = parseFloat(String(dc.setup_amount)) || 0;
              const mAmt = parseFloat(String(dc.monthly_amount)) || 0;
              const total = parseFloat(String(dc.total_amount)) || 0;
              const setupFee = parseFloat(String(dc.setup_fee)) || 0;
              const monthlyFee = parseFloat(String(dc.monthly_fee)) || 0;
              const sPct = parseFloat(String(dc.setup_commission_pct)) || 0;
              const mPct = parseFloat(String(dc.monthly_commission_pct)) || 0;
              const isPaid = dc.status === "paid";
              const isValidated = dc.status === "validated";
              const isSupport = (dc.role || "") === "support";
              const isManual = dc.manual_override === 1;
              return (
                <div key={dc.id} className="p-3 rounded-md bg-background/50 border border-border/50" data-testid={`row-deal-${dc.id}`}>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-foreground truncate">{dc.lead_name || "—"}</p>
                        {pkg && dc.package_name && (
                          <span className={`text-xs font-semibold px-1.5 py-0.5 rounded border ${pkg.bg} ${pkg.color}`} data-testid={`badge-pkg-${dc.id}`}>
                            {dc.package_name}
                          </span>
                        )}
                        {isSupport
                          ? <span className="text-xs px-1.5 py-0.5 rounded bg-yellow-400/10 text-yellow-400 border border-yellow-400/20">🤝 Support</span>
                          : <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">🎯 Closer</span>
                        }
                        {isManual && <span className="text-xs px-1 py-0 rounded bg-purple-400/10 text-purple-400 border border-purple-400/20">✏️ Override</span>}
                      </div>
                      {dc.member_name && <p className="text-xs text-muted-foreground mt-0.5">{dc.member_name}</p>}
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <p className="text-sm font-bold text-primary">{total > 0 ? fmtN(total) : "—"}</p>
                      {/* Status badge: 🟡 pending, 🟢 validated, 🔵 paid */}
                      {isPaid ? (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-400/15 text-blue-400" data-testid={`badge-status-${dc.id}`}>🔵 Payé</span>
                      ) : isValidated ? (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-400/15 text-emerald-400" data-testid={`badge-status-${dc.id}`}>🟢 Validé</span>
                      ) : (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-yellow-400/15 text-yellow-400" data-testid={`badge-status-${dc.id}`}>🟡 En attente</span>
                      )}
                      {/* Admin: Pay button for validated commissions */}
                      {isAdmin && isValidated && (
                        <Button size="sm" className="h-6 text-xs px-2 py-0 mt-1 block" onClick={() => payMutation.mutate(dc.id)} disabled={payMutation.isPending} data-testid={`btn-pay-${dc.id}`}>
                          💸 Payer
                        </Button>
                      )}
                    </div>
                  </div>
                  {/* Formula breakdown — use package fees, not deal_value */}
                  <div className="grid grid-cols-2 gap-1.5 mt-1 p-2 rounded bg-muted/20">
                    {isSupport ? (
                      <div className="flex items-center justify-between text-xs col-span-2">
                        <span className="text-muted-foreground">
                          {monthlyFee > 0 ? `Mensuel (${fmtN(monthlyFee)} × ${mPct}%)` : `Commission Support ${mPct}%`}
                        </span>
                        <span className="font-semibold text-yellow-400">{mAmt > 0 ? fmtN(mAmt) : "—"}</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            {setupFee > 0 ? `Setup (${fmtN(setupFee)} × ${sPct}%)` : `Setup ${sPct}%`}
                          </span>
                          <span className="font-semibold text-primary">{sAmt > 0 ? fmtN(sAmt) : "—"}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            {monthlyFee > 0 ? `Mensuel (${fmtN(monthlyFee)} × ${mPct}%)` : `Mensuel ${mPct}%`}
                          </span>
                          <span className="font-semibold text-yellow-400">{mAmt > 0 ? fmtN(mAmt) : "—"}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Package Analytics — Admin only */}
      {isAdmin && pkgAnalytics && pkgAnalytics.packages.length > 0 && (
        <Card className="bg-card border-card-border" data-testid="section-package-analytics">
          <CardHeader className="px-5 py-4 border-b border-card-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary" /> 📊 Package Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="grid grid-cols-2 gap-6">
              {/* Donut chart */}
              <div>
                <p className="text-xs text-muted-foreground mb-3 uppercase tracking-wider">Distribution</p>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={pkgAnalytics.packages} dataKey="total" nameKey="package_name" cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3}>
                      {pkgAnalytics.packages.map((p, i) => (
                        <Cell key={i} fill={getPkgChartColor(p.package_name)} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: any) => [`${v} leads`, "Total"]}
                      contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px", fontSize: "12px" }}
                    />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Conversion stats */}
              <div>
                <p className="text-xs text-muted-foreground mb-3 uppercase tracking-wider">Conversion & Revenue</p>
                <div className="space-y-3">
                  {pkgAnalytics.packages.map(p => {
                    const style = getPkgStyle(p.package_name);
                    const isBest = pkgAnalytics.packages.reduce((prev, cur) => cur.conversion_rate > prev.conversion_rate ? cur : prev, pkgAnalytics.packages[0])?.package_name === p.package_name;
                    return (
                      <div key={p.package_name} className={`p-2.5 rounded-lg border ${style?.bg ?? "bg-muted/20 border-border"}`} data-testid={`row-pkg-analytics-${p.package_name}`}>
                        <div className="flex items-center justify-between mb-1">
                          <span className={`text-xs font-bold ${style?.color ?? "text-foreground"}`}>
                            {p.package_name} {isBest && p.closed > 0 ? "🚀" : ""}
                          </span>
                          <span className={`text-xs font-extrabold ${style?.color ?? "text-foreground"}`}>{p.conversion_rate}%</span>
                        </div>
                        <div className="h-1.5 bg-black/20 rounded-full overflow-hidden mb-1">
                          <div className="h-full rounded-full" style={{ width: `${p.conversion_rate}%`, background: getPkgChartColor(p.package_name) }} />
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>{p.total} leads · {p.closed} closés</span>
                          {p.top_seller && <span>👑 {p.top_seller.name}</span>}
                        </div>
                        {p.revenue_total > 0 && (
                          <p className="text-xs font-semibold text-foreground mt-1">
                            Revenue: {fmtN(p.revenue_setup)} setup + {fmtN(p.revenue_monthly)} /mo
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Team Leaderboard — admin */}
      {isAdmin && data?.teamBreakdown && data.teamBreakdown.length > 0 && (
        <Card className="bg-card border-card-border">
          <CardHeader className="px-5 py-4 border-b border-card-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Trophy className="w-4 h-4 text-yellow-400" /> Classement Équipe
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 space-y-2" data-testid="section-team-leaderboard">
            {data.teamBreakdown.map((m, i) => (
              <div key={m.id} className="flex items-center gap-3 p-3 rounded-md bg-background/50 border border-border/50 relative overflow-hidden" data-testid={`row-leaderboard-${m.id}`}>
                <div className="absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-emerald-400/30 to-transparent" style={{ width: `${Math.min((m.revenue / maxEarned) * 100, 100)}%` }} />
                <span className={`text-lg font-bold w-6 text-center ${i === 0 ? "text-yellow-400" : i === 1 ? "text-zinc-400" : i === 2 ? "text-amber-600" : "text-muted-foreground"}`}>
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                </span>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 border"
                  style={{ background: `${m.avatar_color}20`, color: m.avatar_color, borderColor: `${m.avatar_color}40` }}>
                  {m.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-foreground">{m.name}</p>
                    {(m.setup_commission_pct > 0 || m.monthly_commission_pct > 0) && (
                      <span className="text-xs px-1 rounded bg-primary/10 text-primary border border-primary/20">🎯</span>
                    )}
                    {(m.support_commission_rate ?? 0) > 0 && (
                      <span className="text-xs px-1 rounded bg-yellow-400/10 text-yellow-400 border border-yellow-400/20">🤝</span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{m.closed} closés · {m.leads} leads · comm. {fmt(m.earned)}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-emerald-400" data-testid={`text-member-revenue-${m.id}`}>{fmt(m.revenue)}</p>
                  <p className="text-xs text-muted-foreground">CA généré</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Hottest Lead */}
      {data?.hottestLead && (
        <Card className="bg-card border-card-border">
          <CardContent className="p-4 flex items-center gap-4">
            <span className="text-2xl">🔥</span>
            <div className="flex-1">
              <p className="text-sm font-bold text-foreground" data-testid="text-hottest-lead-name">{data.hottestLead.name}</p>
              <p className="text-xs text-primary mt-0.5" data-testid="text-hottest-lead-score">
                Score: {data.hottestLead.score}/100 · {fmt(data.hottestLead.deal_value ?? 0)}
              </p>
            </div>
            <span className="text-xs text-muted-foreground">Meilleur Lead</span>
          </CardContent>
        </Card>
      )}

      {/* Rates Editor Modal */}
      {showRatesEditor && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" data-testid="modal-rates-editor">
          <div className="bg-card border border-primary/20 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
              <Settings className="w-4 h-4 text-primary" /> Taux de Commission Globaux
            </h3>
            <p className="text-xs text-muted-foreground mb-4">Ces taux s'appliquent globalement. Pour des taux personnalisés, utilisez la page Équipe.</p>
            <div className="space-y-4 mb-5">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">💼 Setup Fee (%)</label>
                <input type="number" min="0" max="100" step="0.5" value={setupInput} onChange={e => setSetupInput(e.target.value)}
                  className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                  data-testid="input-setup-rate" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">🔄 Abonnement Mensuel (%)</label>
                <input type="number" min="0" max="100" step="0.5" value={monthlyInput} onChange={e => setMonthlyInput(e.target.value)}
                  className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                  data-testid="input-monthly-rate" />
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="ghost" onClick={() => setShowRatesEditor(false)} className="flex-1" data-testid="button-cancel-rates">Annuler</Button>
              <Button onClick={() => saveRatesMutation.mutate()} disabled={saveRatesMutation.isPending} className="flex-[2]" data-testid="button-save-rates">
                {saveRatesMutation.isPending ? "Saving..." : "✅ Enregistrer"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
