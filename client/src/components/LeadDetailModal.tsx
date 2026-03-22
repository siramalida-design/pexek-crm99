import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  X,
  Mail,
  Phone,
  Building2,
  Calendar,
  TrendingUp,
  FileText,
  MessageSquare,
  Trash2,
  ChevronDown,
  Loader2,
  Copy,
  Check,
  Sparkles,
  RefreshCw,
  Package,
  Edit2,
  Save,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Lead } from "@shared/schema";
import { LEAD_STATUSES } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  STATUS_CONFIG,
  SOURCE_CONFIG,
  formatDate,
  formatCurrency,
  getScoreColor,
  getScoreBg,
} from "@/lib/utils";
import { cn } from "@/lib/utils";

interface LeadDetailModalProps {
  leadId: string | null;
  onClose: () => void;
}

export function LeadDetailModal({ leadId, onClose }: LeadDetailModalProps) {
  const { toast } = useToast();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [activeScriptTab, setActiveScriptTab] = useState<"fr" | "en" | "darija">("fr");
  const [localScripts, setLocalScripts] = useState<Lead["closingScripts"] | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "", phone: "", niche: "", city: "", website: "",
    contact_person: "", contact_whatsapp: "", deal_value: "", notes: "",
    closer_id: "", support_manager_id: "",
  });
  const [showDealFinancials, setShowDealFinancials] = useState(false);
  const [dealFinancials, setDealFinancials] = useState({ closer_setup: "", closer_monthly: "", support_monthly: "" });

  const currentUser = (() => {
    try { return JSON.parse(localStorage.getItem("pexek_user") || "null"); } catch { return null; }
  })();
  const isAdmin = !!(currentUser?.is_admin === 1 || currentUser?.is_admin === true || currentUser?.role === "admin");

  const { data: lead, isLoading } = useQuery<Lead>({
    queryKey: [`/api/leads/${leadId}`],
    enabled: !!leadId,
  });

  const { data: teamMembers = [] } = useQuery<Array<{ id: number; name: string; role: string }>>({
    queryKey: ["/api/team/members"],
    enabled: !!leadId,
  });

  const statusMutation = useMutation({
    mutationFn: async (status: string) => {
      const res = await apiRequest("PATCH", `/api/leads/${leadId}/status`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/leads", leadId] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
      toast({ title: "Status updated" });
    },
    onError: () => toast({ title: "Failed to update status", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/leads/${leadId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
      toast({ title: "Lead deleted" });
      onClose();
    },
    onError: () => toast({ title: "Failed to delete lead", variant: "destructive" }),
  });

  const generateScriptsMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/leads/${leadId}/scripts`);
      return res.json();
    },
    onSuccess: (data) => {
      if (data.scripts) {
        setLocalScripts(data.scripts);
        setActiveScriptTab("fr");
        queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
        toast({ title: "✅ 3 scripts générés !" });
      }
    },
    onError: () => toast({ title: "Erreur génération scripts", variant: "destructive" }),
  });

  const editMutation = useMutation({
    mutationFn: async () => {
      const body: any = {};
      if (editForm.name.trim()) body.name = editForm.name.trim();
      if (editForm.phone !== undefined) body.phone = editForm.phone;
      if (editForm.contact_person !== undefined) body.contact_person = editForm.contact_person;
      if (editForm.contact_whatsapp !== undefined) body.contact_whatsapp = editForm.contact_whatsapp;
      if (editForm.deal_value !== "") body.deal_value = parseFloat(editForm.deal_value) || 0;
      body.niche = editForm.niche;
      body.city = editForm.city;
      body.website = editForm.website;
      body.notes = editForm.notes;
      if (editForm.closer_id !== undefined) body.closer_id = editForm.closer_id && editForm.closer_id !== "none" ? parseInt(editForm.closer_id) : null;
      if (editForm.support_manager_id !== undefined) body.support_manager_id = editForm.support_manager_id && editForm.support_manager_id !== "none" ? parseInt(editForm.support_manager_id) : null;
      const res = await apiRequest("PATCH", `/api/leads/${leadId}`, body);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/commission-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({ title: "✅ Lead mis à jour !" });
      setEditMode(false);
    },
    onError: (e: any) => toast({ title: "Erreur: " + (e.message || "Echec"), variant: "destructive" }),
  });

  const openEditMode = (l: Lead) => {
    setEditForm({
      name: l.name || "",
      phone: l.phone || "",
      niche: l.notes?.match(/Niche: ([^\n]+)/)?.[1]?.trim() ?? "",
      city: l.notes?.match(/(?:Ville|City): ([^\n]+)/)?.[1]?.trim() ?? "",
      website: l.notes?.match(/Website: ([^\n]+)/)?.[1]?.trim() ?? "",
      contact_person: (l as any).contactName || "",
      contact_whatsapp: (l as any).contactWhatsApp || "",
      deal_value: String((l as any).dealValue || l.value || ""),
      notes: l.notes?.replace(/^(?:Niche|Ville|City|Website): [^\n]+\n?/gm, "").trim() ?? "",
      closer_id: l.closerId ? String(l.closerId) : "",
      support_manager_id: l.supportManagerId ? String(l.supportManagerId) : "",
    });
    setEditMode(true);
  };

  const [customSetup, setCustomSetup] = useState("");
  const [customMonthly, setCustomMonthly] = useState("");
  const [showCustomInputs, setShowCustomInputs] = useState(false);

  const { data: packages } = useQuery<any[]>({
    queryKey: ["/api/packages"],
    enabled: !!leadId,
  });

  const assignPackageMutation = useMutation({
    mutationFn: async ({ pkgId, customSetupFee, customMonthlyFee }: { pkgId: number; customSetupFee?: number; customMonthlyFee?: number }) => {
      const body: any = { package_id: pkgId };
      if (customSetupFee) body.custom_setup = customSetupFee;
      if (customMonthlyFee) body.custom_monthly = customMonthlyFee;
      const res = await apiRequest("PATCH", `/api/leads/${leadId}/package`, body);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/commission-dashboard"] });
      setShowCustomInputs(false);
      toast({ title: `📦 ${data.package?.name} sélectionné !` + (data.commission ? ` · Commission: ${Math.round(data.commission.total).toLocaleString("fr-MA")} DH` : "") });
    },
    onError: () => toast({ title: "Erreur assignation package", variant: "destructive" }),
  });

  const validateDealMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/leads/${leadId}/validate`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/pending-validation"] });
      queryClient.invalidateQueries({ queryKey: ["/api/commission-dashboard"] });
      toast({ title: "✅ Deal validé — commissions confirmées" });
    },
    onError: () => toast({ title: "Erreur validation", variant: "destructive" }),
  });

  const dealFinancialsMutation = useMutation({
    mutationFn: async () => {
      if (!lead) return;
      const promises: Promise<any>[] = [];
      if (lead.closerId && (dealFinancials.closer_setup || dealFinancials.closer_monthly)) {
        const res = apiRequest("POST", `/api/leads/${leadId}/deal-commission`, {
          user_id: lead.closerId,
          role: "closer",
          override_setup_amount: parseFloat(dealFinancials.closer_setup) || 0,
          override_monthly_amount: parseFloat(dealFinancials.closer_monthly) || 0,
        });
        promises.push(res);
      }
      if (lead.supportManagerId && dealFinancials.support_monthly) {
        const res = apiRequest("POST", `/api/leads/${leadId}/deal-commission`, {
          user_id: lead.supportManagerId,
          role: "support",
          override_setup_amount: 0,
          override_monthly_amount: parseFloat(dealFinancials.support_monthly) || 0,
        });
        promises.push(res);
      }
      await Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/leads/${leadId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/commission-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/pending-validation"] });
      setShowDealFinancials(false);
      toast({ title: "💰 Commissions enregistrées" });
    },
    onError: () => toast({ title: "Erreur enregistrement commission", variant: "destructive" }),
  });

  const copyScript = async () => {
    if (lead?.closingScript) {
      await navigator.clipboard.writeText(lead.closingScript);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    }
  };

  const copyScriptVersion = async (lang: "fr" | "en" | "darija") => {
    const scripts = localScripts || lead?.closingScripts;
    const text = scripts?.[lang]?.fullScript || "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    const labels = { fr: "Français", en: "English", darija: "Darija" };
    toast({ title: `✅ Script ${labels[lang]} copié !` });
  };

  const whatsappScriptVersion = (lang: "fr" | "en" | "darija") => {
    const scripts = localScripts || lead?.closingScripts;
    const text = scripts?.[lang]?.fullScript || "";
    if (!text) return;
    window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank");
  };

  const getInitials = (name: string) =>
    name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <>
      <Dialog open={!!leadId} onOpenChange={(v) => !v && onClose()}>
        <DialogContent className="max-w-2xl bg-card border-card-border max-h-[90vh] overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-48">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : lead ? (
            <>
              <DialogHeader>
                <DialogDescription className="sr-only">
                  Lead details, contact information, status management, and closing script.
                </DialogDescription>
                <div className="flex items-start gap-4">
                  <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/20 text-primary font-bold text-lg shrink-0">
                    {getInitials(lead.name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <DialogTitle className="text-xl font-bold" data-testid="text-lead-name">
                      {lead.name}
                    </DialogTitle>
                    <p className="text-sm text-muted-foreground mt-0.5">{lead.company || "No company"}</p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium",
                          STATUS_CONFIG[lead.status].bg,
                          STATUS_CONFIG[lead.status].color
                        )}
                        data-testid="status-lead-status"
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${STATUS_CONFIG[lead.status].dot}`} />
                        {STATUS_CONFIG[lead.status].label}
                      </span>
                      <span className={cn("text-xs font-medium", SOURCE_CONFIG[lead.source].color)}>
                        via {SOURCE_CONFIG[lead.source].label}
                      </span>
                      {lead.closerName && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-primary/12 text-primary border border-primary/20" data-testid={`badge-closer-${lead.id}`}>
                          🎯 Closer: {lead.closerName}
                        </span>
                      )}
                      {lead.supportManagerName && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-yellow-400/12 text-yellow-400 border border-yellow-400/20" data-testid={`badge-support-${lead.id}`}>
                          🤝 Support: {lead.supportManagerName}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-2xl font-bold text-emerald-400">{formatCurrency(lead.value)}</p>
                    <div className="flex items-center gap-1.5 justify-end mt-1">
                      <div className="relative w-20 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className={cn("absolute left-0 top-0 h-full rounded-full", getScoreBg(lead.score))}
                          style={{ width: `${lead.score}%` }}
                        />
                      </div>
                      <span className={cn("text-xs font-bold", getScoreColor(lead.score))}>
                        {lead.score}
                      </span>
                    </div>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-5 mt-2">
                {/* ── EDIT PANEL ── */}
                {editMode && (
                  <div className="p-4 rounded-xl border border-primary/30 bg-primary/5 space-y-4" data-testid="section-edit-lead">
                    <p className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                      <Edit2 className="w-3.5 h-3.5" /> Modifier le lead
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: "🏢 Nom Business", key: "name", placeholder: "Nom de l'entreprise" },
                        { label: "📞 Téléphone", key: "phone", placeholder: "+212600000000" },
                        { label: "🎯 Niche / Secteur", key: "niche", placeholder: "e.g. Real Estate" },
                        { label: "🏙️ Ville", key: "city", placeholder: "Casablanca" },
                        { label: "🌐 Website", key: "website", placeholder: "https://..." },
                        { label: "👤 Contact Person", key: "contact_person", placeholder: "Prénom Nom" },
                        { label: "📱 Contact WhatsApp", key: "contact_whatsapp", placeholder: "+212600000000" },
                      ].map(({ label, key, placeholder }) => (
                        <div key={key} className={key === "niche" || key === "website" ? "col-span-2" : ""}>
                          <label className="block text-xs font-semibold text-muted-foreground mb-1">{label}</label>
                          <input
                            className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:border-primary transition-colors"
                            value={editForm[key as keyof typeof editForm]}
                            onChange={e => setEditForm(f => ({ ...f, [key]: e.target.value }))}
                            placeholder={placeholder}
                            data-testid={`input-edit-${key}`}
                          />
                        </div>
                      ))}
                      <div className="col-span-2">
                        <label className="block text-xs font-semibold text-muted-foreground mb-1">💰 Pipeline Value (DH) — Valeur totale du deal</label>
                        <input
                          type="number"
                          min="0"
                          className="w-full bg-background border border-primary/40 rounded-lg px-3 py-2 text-sm font-bold text-primary outline-none focus:border-primary transition-colors"
                          value={editForm.deal_value}
                          onChange={e => setEditForm(f => ({ ...f, deal_value: e.target.value }))}
                          placeholder="ex: 20000"
                          data-testid="input-edit-deal-value"
                        />
                        {editForm.deal_value && parseFloat(editForm.deal_value) > 0 && (
                          <div className="mt-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
                            <span className="text-xs text-muted-foreground">
                              {parseFloat(editForm.deal_value).toLocaleString("fr-MA")} DH × {currentUser?.setup_commission_pct ?? 15}% (setup) =
                            </span>
                            <span className="text-sm font-bold text-emerald-400" data-testid="text-commission-preview">
                              {(parseFloat(editForm.deal_value) * ((currentUser?.setup_commission_pct ?? 15) / 100)).toLocaleString("fr-MA")} DH 💰
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                    {/* Team Assignment */}
                    <div className="col-span-2 grid grid-cols-2 gap-3 p-3 rounded-lg border border-border/40 bg-muted/10">
                      <p className="col-span-2 text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">👥 Attribution Équipe</p>
                      <div>
                        <label className="block text-xs font-semibold text-muted-foreground mb-1">🎯 Closer (Principal)</label>
                        <select
                          className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:border-primary transition-colors"
                          value={editForm.closer_id || ""}
                          onChange={e => setEditForm(f => ({ ...f, closer_id: e.target.value }))}
                          data-testid="select-edit-closer"
                        >
                          <option value="">— Aucun —</option>
                          {teamMembers.map(m => (
                            <option key={`ec-${m.id}`} value={String(m.id)}>{m.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-muted-foreground mb-1">🤝 Support Manager</label>
                        <select
                          className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:border-primary transition-colors"
                          value={editForm.support_manager_id || ""}
                          onChange={e => setEditForm(f => ({ ...f, support_manager_id: e.target.value }))}
                          data-testid="select-edit-support"
                        >
                          <option value="">— Aucun —</option>
                          {teamMembers.map(m => (
                            <option key={`es-${m.id}`} value={String(m.id)}>{m.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-muted-foreground mb-1">📝 Notes additionnelles</label>
                      <textarea
                        rows={3}
                        className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:border-primary transition-colors resize-none"
                        value={editForm.notes}
                        onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))}
                        placeholder="Infos supplémentaires..."
                        data-testid="textarea-edit-notes"
                      />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Button variant="ghost" size="sm" onClick={() => setEditMode(false)} data-testid="button-cancel-edit">Annuler</Button>
                      <Button
                        size="sm"
                        onClick={() => editMutation.mutate()}
                        disabled={editMutation.isPending}
                        className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                        data-testid="button-save-edit"
                      >
                        {editMutation.isPending ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />Sauvegarde...</> : <><Save className="w-3.5 h-3.5 mr-1.5" />✅ Enregistrer</>}
                      </Button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3">
                  {lead.email && (
                    <a
                      href={`mailto:${lead.email}`}
                      className="flex items-center gap-2 p-3 rounded-md bg-background border border-border text-sm hover:border-primary/50 transition-colors"
                      data-testid="link-lead-email"
                    >
                      <Mail className="w-4 h-4 text-primary shrink-0" />
                      <span className="truncate text-xs">{lead.email}</span>
                    </a>
                  )}
                  {lead.phone && (
                    <a
                      href={`tel:${lead.phone}`}
                      className="flex items-center gap-2 p-3 rounded-md bg-background border border-border text-sm hover:border-primary/50 transition-colors"
                      data-testid="link-lead-phone"
                    >
                      <Phone className="w-4 h-4 text-primary shrink-0" />
                      <span className="truncate text-xs">{lead.phone}</span>
                    </a>
                  )}
                  <div className="flex items-center gap-2 p-3 rounded-md bg-background border border-border text-sm">
                    <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="truncate text-xs text-muted-foreground">{formatDate(lead.createdAt)}</span>
                  </div>
                </div>

                {(lead.contactName || lead.contactWhatsApp || lead.isAuditLead) && (
                  <div className="p-3 rounded-md bg-emerald-500/5 border border-emerald-500/20 space-y-2" data-testid="section-audit-contact">
                    <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                      🌐 Audit Lead Contact Info
                    </p>
                    {lead.contactName && (
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground text-xs w-28 shrink-0">Contact Name</span>
                        <span className="text-foreground font-medium text-xs" data-testid="text-contact-name">{lead.contactName}</span>
                      </div>
                    )}
                    {lead.contactWhatsApp && (
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground text-xs w-28 shrink-0">WhatsApp</span>
                        <a
                          href={`https://wa.me/${lead.contactWhatsApp.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-emerald-400 hover:text-emerald-300 text-xs font-medium transition-colors"
                          data-testid="link-contact-whatsapp"
                        >
                          📱 {lead.contactWhatsApp}
                        </a>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground text-xs w-28 shrink-0">Source</span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/15 text-emerald-400">
                        🌐 Public Audit Page
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-2">
                    Update Status
                  </label>
                  <Select
                    value={lead.status}
                    onValueChange={(v) => statusMutation.mutate(v)}
                    disabled={statusMutation.isPending}
                  >
                    <SelectTrigger
                      className="bg-background border-border w-full"
                      data-testid="select-update-status"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LEAD_STATUSES.map((s) => (
                        <SelectItem key={`detail-status-${s}`} value={s}>
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${STATUS_CONFIG[s].dot}`} />
                            {STATUS_CONFIG[s].label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {lead.notes && (
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 mb-2">
                      <FileText className="w-3.5 h-3.5" />
                      Notes
                    </label>
                    <div
                      className="p-3 rounded-md bg-background border border-border text-sm text-foreground/80 leading-relaxed"
                      data-testid="text-lead-notes"
                    >
                      {lead.notes}
                    </div>
                  </div>
                )}

                {/* AI Closing Scripts — 3-tab */}
                <div data-testid="section-closing-scripts">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" />
                      💬 AI Closing Scripts
                    </label>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => generateScriptsMutation.mutate()}
                      disabled={generateScriptsMutation.isPending}
                      className="h-7 text-xs gap-1.5 text-emerald-400 hover:text-emerald-300 border border-emerald-400/30 hover:border-emerald-400/60"
                      data-testid="button-generate-scripts"
                    >
                      {generateScriptsMutation.isPending ? (
                        <><Loader2 className="w-3 h-3 animate-spin" /> Génération...</>
                      ) : (localScripts || lead.closingScripts) ? (
                        <><RefreshCw className="w-3 h-3" /> Régénérer</>
                      ) : (
                        <><Sparkles className="w-3 h-3" /> Générer 3 Scripts</>
                      )}
                    </Button>
                  </div>

                  {generateScriptsMutation.isPending ? (
                    <div className="flex flex-col items-center justify-center py-8 gap-3 rounded-md border border-border bg-background/50">
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                      <p className="text-xs text-muted-foreground">PEXEK AI génère 3 scripts personnalisés...</p>
                    </div>
                  ) : (() => {
                    const scripts = localScripts || lead.closingScripts;
                    const tabs = [
                      { key: "fr" as const, icon: "🇫🇷", label: "Français", dir: "ltr" },
                      { key: "en" as const, icon: "🇬🇧", label: "English", dir: "ltr" },
                      { key: "darija" as const, icon: "🇲🇦", label: "الدارجة", dir: "rtl" },
                    ];
                    if (scripts?.fr?.fullScript) {
                      return (
                        <div className="rounded-md border border-border overflow-hidden" data-testid="container-scripts-tabs">
                          <div className="flex border-b border-border bg-background/50">
                            {tabs.map((t) => (
                              <button
                                key={t.key}
                                onClick={() => setActiveScriptTab(t.key)}
                                className={`flex-1 py-2 text-xs font-semibold transition-colors ${activeScriptTab === t.key ? "border-b-2 border-primary text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground border-b-2 border-transparent"}`}
                                data-testid={`tab-script-${t.key}`}
                              >
                                {t.icon} {t.label}
                              </button>
                            ))}
                          </div>
                          {tabs.map((t) => (
                            <div key={t.key} style={{ display: activeScriptTab === t.key ? "block" : "none" }} className="p-3">
                              <div className="text-xs text-muted-foreground bg-muted/30 rounded px-2 py-1 mb-2 flex items-center gap-1.5">
                                <span>🎯</span>
                                <span>{scripts[t.key]?.tone || ""}</span>
                              </div>
                              <div
                                className="text-xs leading-relaxed text-foreground/85 bg-primary/5 border border-primary/15 rounded-md p-3 max-h-48 overflow-y-auto whitespace-pre-wrap mb-2"
                                style={{ direction: t.dir as any, fontFamily: t.dir === "rtl" ? "Tajawal, sans-serif" : undefined }}
                                data-testid={`text-script-${t.key}`}
                              >
                                {scripts[t.key]?.fullScript || "Script non disponible"}
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => copyScriptVersion(t.key)}
                                  className="flex-1 h-7 text-xs gap-1"
                                  data-testid={`button-copy-script-${t.key}`}
                                >
                                  <Copy className="w-3 h-3" /> Copier
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => whatsappScriptVersion(t.key)}
                                  className="flex-1 h-7 text-xs gap-1 text-green-400 border-green-400/30 hover:border-green-400/60"
                                  data-testid={`button-wa-script-${t.key}`}
                                >
                                  📲 WhatsApp
                                </Button>
                              </div>
                            </div>
                          ))}
                          <p className="text-center text-muted-foreground/40 text-xs pb-2">Généré par PEXEK Sales Strategist AI ✨</p>
                        </div>
                      );
                    }
                    if (lead.closingScript && !scripts) {
                      return (
                        <div className="p-3 rounded-md bg-primary/5 border border-primary/20 text-xs text-foreground/85 leading-relaxed italic" data-testid="text-closing-script">
                          "{lead.closingScript}"
                          <p className="text-muted-foreground/60 text-xs text-center mt-2 not-italic">↑ Script basique — cliquez "Générer 3 Scripts" pour upgrader</p>
                        </div>
                      );
                    }
                    return (
                      <div className="py-8 text-center text-muted-foreground/60 text-xs flex flex-col items-center gap-2 border border-border rounded-md">
                        <span className="text-2xl">📝</span>
                        Cliquez "Générer 3 Scripts" pour créer des scripts personnalisés
                      </div>
                    );
                  })()}
                </div>

                {/* Admin: Edit Deal Financials */}
                {isAdmin && lead.status === "closed_won" && (
                  <div className="border border-primary/20 rounded-xl p-3 bg-primary/5" data-testid="section-deal-financials">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-semibold text-primary uppercase tracking-wider flex items-center gap-1.5">
                        💰 Deal Financials — Commissions
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => validateDealMutation.mutate()}
                          disabled={validateDealMutation.isPending}
                          className="text-xs px-2 py-1 rounded bg-emerald-400/20 text-emerald-400 hover:bg-emerald-400/30 font-semibold transition-colors"
                          data-testid="button-validate-deal"
                        >
                          ✅ Valider
                        </button>
                        <button
                          onClick={() => setShowDealFinancials(!showDealFinancials)}
                          className="text-xs px-2 py-1 rounded bg-primary/20 text-primary hover:bg-primary/30 font-semibold transition-colors"
                          data-testid="button-edit-deal-financials"
                        >
                          ✏️ Override
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs mb-2">
                      <div className="text-muted-foreground">Setup Fee: <span className="text-foreground font-semibold">{(lead as any).setup_fee > 0 ? new Intl.NumberFormat("fr-MA").format((lead as any).setup_fee) + " DH" : "—"}</span></div>
                      <div className="text-muted-foreground">Mensuel: <span className="text-foreground font-semibold">{(lead as any).monthly_fee > 0 ? new Intl.NumberFormat("fr-MA").format((lead as any).monthly_fee) + " DH/mo" : "—"}</span></div>
                    </div>
                    {showDealFinancials && (
                      <div className="space-y-3 mt-3 p-3 rounded-lg bg-background/60 border border-border/50">
                        <p className="text-xs text-muted-foreground">Entrer les montants nets de commission pour chaque membre :</p>
                        {lead.closerName && (
                          <div>
                            <p className="text-xs font-semibold text-primary mb-1">🎯 Closer: {lead.closerName}</p>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-xs text-muted-foreground block mb-1">Setup Commission (DH)</label>
                                <input
                                  type="number" placeholder="ex: 1050"
                                  value={dealFinancials.closer_setup}
                                  onChange={e => setDealFinancials(f => ({ ...f, closer_setup: e.target.value }))}
                                  className="w-full text-xs px-2 py-1.5 rounded bg-muted/50 border border-border text-foreground"
                                  data-testid="input-closer-setup"
                                />
                              </div>
                              <div>
                                <label className="text-xs text-muted-foreground block mb-1">Mensuel Commission (DH)</label>
                                <input
                                  type="number" placeholder="ex: 130"
                                  value={dealFinancials.closer_monthly}
                                  onChange={e => setDealFinancials(f => ({ ...f, closer_monthly: e.target.value }))}
                                  className="w-full text-xs px-2 py-1.5 rounded bg-muted/50 border border-border text-foreground"
                                  data-testid="input-closer-monthly"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                        {lead.supportManagerName && (
                          <div>
                            <p className="text-xs font-semibold text-yellow-400 mb-1">🤝 Support: {lead.supportManagerName}</p>
                            <div>
                              <label className="text-xs text-muted-foreground block mb-1">Mensuel Commission (DH)</label>
                              <input
                                type="number" placeholder="ex: 90"
                                value={dealFinancials.support_monthly}
                                onChange={e => setDealFinancials(f => ({ ...f, support_monthly: e.target.value }))}
                                className="w-full text-xs px-2 py-1.5 rounded bg-muted/50 border border-border text-foreground"
                                data-testid="input-support-monthly"
                              />
                            </div>
                          </div>
                        )}
                        {!lead.closerName && !lead.supportManagerName && (
                          <p className="text-xs text-muted-foreground italic">Assignez d'abord un Closer ou Support via "Modifier le lead"</p>
                        )}
                        <div className="flex items-center gap-2 pt-1">
                          <Button size="sm" className="h-7 text-xs" onClick={() => dealFinancialsMutation.mutate()} disabled={dealFinancialsMutation.isPending || (!lead.closerName && !lead.supportManagerName)} data-testid="button-save-financials">
                            {dealFinancialsMutation.isPending ? "..." : "💾 Enregistrer"}
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setShowDealFinancials(false)}>Annuler</Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Package Selector — visible to all members */}
                {packages && packages.length > 0 && (
                  <div data-testid="section-package-selector">
                    <div className="flex items-center gap-1.5 mb-3">
                      <Package className="w-3.5 h-3.5 text-muted-foreground" />
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        📦 Package PEXEK
                      </label>
                    </div>
                    <div className="space-y-2">
                      {packages.map((pkg: any) => {
                        const isSelected = (lead as any).package_id === pkg.id;
                        const isCustom = pkg.name === "Custom Solution";
                        const features: string[] = Array.isArray(pkg.features) ? pkg.features : [];
                        return (
                          <div
                            key={pkg.id}
                            className="rounded-xl border-2 transition-all duration-200 relative overflow-hidden"
                            style={{
                              borderColor: isSelected ? pkg.color : "rgba(255,255,255,0.06)",
                              background: isSelected ? `${pkg.color}10` : "rgba(255,255,255,0.02)",
                            }}
                            data-testid={`package-card-${pkg.id}`}
                          >
                            {pkg.is_bestseller === 1 && (
                              <span className="absolute top-0 right-0 px-3 py-0.5 text-xs font-extrabold"
                                style={{ background: pkg.color, color: "#060d0a" }}>
                                ⭐ BEST
                              </span>
                            )}
                            <button
                              onClick={() => {
                                if (isCustom) {
                                  setShowCustomInputs(s => !s);
                                } else {
                                  assignPackageMutation.mutate({ pkgId: pkg.id });
                                }
                              }}
                              disabled={assignPackageMutation.isPending}
                              className="w-full text-left p-3"
                              data-testid={`button-select-package-${pkg.id}`}
                            >
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-base">{pkg.badge}</span>
                                  <div>
                                    <span className="text-sm font-bold text-foreground">{pkg.name}</span>
                                    {pkg.name_ar && (
                                      <span className="text-xs ml-2" style={{ color: pkg.color, fontFamily: "Tajawal, sans-serif" }}>
                                        {pkg.name_ar}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="text-right">
                                  {isCustom ? (
                                    <div className="text-sm font-extrabold" style={{ color: pkg.color }}>Sur devis</div>
                                  ) : (
                                    <>
                                      <div className="text-sm font-extrabold" style={{ color: pkg.color }}>
                                        {new Intl.NumberFormat("fr-MA").format(pkg.setup_fee)} DH
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        + {new Intl.NumberFormat("fr-MA").format(pkg.monthly_fee)}/mois
                                      </div>
                                    </>
                                  )}
                                </div>
                              </div>
                              {features.length > 0 && (
                                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 mt-1.5">
                                  {features.map((f, fi) => (
                                    <span key={fi} className="text-xs text-muted-foreground flex items-center gap-1">
                                      <span style={{ color: pkg.color }}>✓</span> {f}
                                    </span>
                                  ))}
                                </div>
                              )}
                              {isSelected && (
                                <div className="mt-2 pt-2 border-t border-white/5 flex items-center gap-2">
                                  <span className="text-xs font-semibold text-primary">✅ Package sélectionné</span>
                                </div>
                              )}
                            </button>
                            {isCustom && showCustomInputs && (
                              <div className="px-3 pb-3 space-y-2 border-t border-white/10 pt-2">
                                <p className="text-xs text-muted-foreground font-semibold">🎯 Définir les prix personnalisés</p>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="text-xs text-muted-foreground">Setup (DH)</label>
                                    <input type="number" min="0" placeholder="ex: 12000" value={customSetup}
                                      onChange={e => setCustomSetup(e.target.value)}
                                      className="w-full bg-background border border-border rounded px-2 py-1.5 text-xs text-foreground outline-none focus:border-primary mt-1"
                                      data-testid="input-custom-setup" />
                                  </div>
                                  <div>
                                    <label className="text-xs text-muted-foreground">Mensuel (DH)</label>
                                    <input type="number" min="0" placeholder="ex: 2000" value={customMonthly}
                                      onChange={e => setCustomMonthly(e.target.value)}
                                      className="w-full bg-background border border-border rounded px-2 py-1.5 text-xs text-foreground outline-none focus:border-primary mt-1"
                                      data-testid="input-custom-monthly" />
                                  </div>
                                </div>
                                <Button size="sm" onClick={() => assignPackageMutation.mutate({ pkgId: pkg.id, customSetupFee: parseFloat(customSetup), customMonthlyFee: parseFloat(customMonthly) })}
                                  disabled={assignPackageMutation.isPending || !customSetup}
                                  className="w-full h-7 text-xs gap-1.5" style={{ background: pkg.color, color: "#060d0a" }}
                                  data-testid="button-confirm-custom-package">
                                  {assignPackageMutation.isPending ? "..." : "✅ Confirmer Custom Solution"}
                                </Button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex justify-between pt-2 border-t border-border">
                  {isAdmin ? (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setShowDeleteConfirm(true)}
                      disabled={deleteMutation.isPending}
                      data-testid="button-delete-lead"
                    >
                      <Trash2 className="w-4 h-4 mr-1.5" />
                      Delete Lead
                    </Button>
                  ) : (
                    <div />
                  )}
                  <div className="flex items-center gap-2">
                    {!editMode && (isAdmin || !lead.claimedBy || lead.claimedBy === currentUser?.id) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditMode(lead)}
                        className="border-primary/30 text-primary hover:border-primary/60 hover:bg-primary/5 gap-1.5"
                        data-testid="button-edit-lead"
                      >
                        <Edit2 className="w-3.5 h-3.5" /> Modifier
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={onClose} data-testid="button-close-modal">
                      Fermer
                    </Button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-12 text-muted-foreground">Lead not found</div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent className="bg-card border-card-border">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this lead?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{lead?.name}</strong> and all associated activity logs.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate()}
              className="bg-destructive text-destructive-foreground"
              data-testid="button-confirm-delete"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
