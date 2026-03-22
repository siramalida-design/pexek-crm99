import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Users, Plus, Edit2, Trash2, CheckCircle, Clock, DollarSign } from "lucide-react";

interface TeamMember {
  id: number;
  name: string;
  email: string;
  role: string;
  commission_pct: number;
  setup_commission_pct: number;
  monthly_commission_pct: number;
  avatar_color: string;
  whatsapp?: string | null;
  is_active: number;
  is_admin: number;
  created_at: string;
  last_login: string | null;
  assigned_leads: number;
  closed_deals: number;
  pending_commission: number;
  paid_commission: number;
}

interface Commission {
  id: number;
  user_id: number;
  lead_id: string;
  deal_value: number;
  commission_pct: number;
  commission_amount: number;
  status: string;
  paid_at: string | null;
  created_at: string;
  member_name: string;
  lead_name: string;
}

const ROLE_COLORS: Record<string, string> = {
  admin: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  manager: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  closer: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  setter: "bg-pink-500/20 text-pink-300 border-pink-500/30",
  project_manager: "bg-violet-500/20 text-violet-300 border-violet-500/30",
};

const ROLE_LABELS: Record<string, string> = {
  admin: "👑 Admin",
  manager: "📊 Manager",
  closer: "🎯 Closer",
  setter: "📞 Setter",
  project_manager: "🗂️ Project Manager",
};

const AVATAR_COLORS = [
  "#00e5a0", "#f472b6", "#60a5fa", "#34d399",
  "#fb923c", "#a78bfa", "#fbbf24", "#6366f1", "#ec4899", "#3b82f6",
];

function formatMAD(n: number) {
  return n.toLocaleString("fr-MA") + " MAD";
}

function MemberModal({ member, onClose }: { member: TeamMember | null; onClose: () => void }) {
  const { toast } = useToast();
  const isEdit = !!member;

  const [form, setForm] = useState({
    name: member?.name || "",
    email: member?.email || "",
    password: "",
    role: member?.role || "closer",
    setup_commission_pct: member?.setup_commission_pct ?? 15,
    monthly_commission_pct: member?.monthly_commission_pct ?? 10,
    avatar_color: member?.avatar_color || "#00e5a0",
    whatsapp: (member as any)?.whatsapp || "",
  });
  const [error, setError] = useState("");

  const saveMutation = useMutation({
    mutationFn: async () => {
      setError("");
      const sPct = parseFloat(String(form.setup_commission_pct));
      const mPct = parseFloat(String(form.monthly_commission_pct));
      if (!form.name.trim()) throw new Error("Nom requis");
      if (!isEdit && !form.email.trim()) throw new Error("Email requis");
      if (!isEdit && !form.password.trim()) throw new Error("Mot de passe requis");
      if (isNaN(sPct) || sPct < 0 || sPct > 100) throw new Error("Setup % invalide (0-100)");
      if (isNaN(mPct) || mPct < 0 || mPct > 100) throw new Error("Mensuel % invalide (0-100)");

      console.log("💾 Saving member:", form.name, "Setup:", sPct + "%", "Monthly:", mPct + "%");

      if (isEdit) {
        const body: any = {
          name: form.name.trim(),
          role: form.role,
          setup_commission_pct: sPct,
          monthly_commission_pct: mPct,
          avatar_color: form.avatar_color,
          whatsapp: form.whatsapp.trim() || null,
        };
        if (form.password) body.password = form.password;
        console.log("📤 Saving member:", member!.id, body);
        const res = await apiRequest("PATCH", `/api/team/${member!.id}`, body);
        const data = await res.json();
        console.log("📥 Server response:", data);
        if (!data.success) throw new Error(data.error || "Erreur serveur");
      } else {
        const body = {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          setup_commission_pct: sPct,
          monthly_commission_pct: mPct,
          avatar_color: form.avatar_color,
          whatsapp: form.whatsapp.trim() || null,
        };
        console.log("📤 Adding member:", body);
        const res = await apiRequest("POST", "/api/team", body);
        const data = await res.json();
        console.log("📥 Server response:", data);
        if (!data.success) throw new Error(data.error || "Erreur serveur");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/team"] });
      queryClient.invalidateQueries({ queryKey: ["/api/commission-dashboard"] });
      toast({ title: isEdit ? `✅ ${form.name} mis à jour` : `✅ ${form.name} ajouté` });
      onClose();
    },
    onError: (e: any) => {
      const msg = e.message || "Erreur inconnue";
      setError(msg);
      console.error("❌ Save error:", msg);
      toast({ title: "Erreur", description: msg, variant: "destructive" });
    },
  });

  const setupPreview = (10000 * parseFloat(String(form.setup_commission_pct)) / 100).toLocaleString("fr-MA");
  const monthlyPreview = (1800 * parseFloat(String(form.monthly_commission_pct)) / 100).toLocaleString("fr-MA");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h3 className="font-semibold text-foreground">{isEdit ? `✏️ Modifier — ${member.name}` : "➕ Ajouter membre"}</h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors text-lg">✕</button>
        </div>
        <div className="p-6 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Nom complet</label>
            <input
              className="w-full bg-muted/30 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary transition-colors"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Youssef Alami"
              data-testid="input-member-name"
            />
          </div>
          {/* Email — editable only for new, readonly for edit */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Email</label>
            <input
              type="email"
              readOnly={isEdit}
              className={`w-full bg-muted/30 border border-border rounded-lg px-3 py-2.5 text-sm outline-none transition-colors ${isEdit ? "text-muted-foreground cursor-default" : "text-foreground focus:border-primary"}`}
              value={isEdit ? member.email : form.email}
              onChange={e => !isEdit && setForm(f => ({ ...f, email: e.target.value }))}
              placeholder="membre@pexek.ma"
              data-testid="input-member-email"
            />
          </div>
          {/* Password */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
              🔒 {isEdit ? "Nouveau mot de passe (laisser vide = inchangé)" : "Mot de passe"}
            </label>
            <input
              type="password"
              className="w-full bg-muted/30 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary transition-colors"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              placeholder={isEdit ? "••••••••" : "Minimum 4 caractères"}
              data-testid="input-member-password"
            />
          </div>
          {/* Role */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">🎭 Rôle</label>
            <select
              className="w-full bg-muted/30 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary transition-colors"
              value={form.role}
              onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
              data-testid="select-member-role"
            >
              <option value="closer">🎯 Closer</option>
              <option value="setter">📞 Setter</option>
              <option value="manager">📊 Manager</option>
              <option value="project_manager">🗂️ Project Manager</option>
            </select>
          </div>
          {/* WhatsApp */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">📱 WhatsApp</label>
            <input
              type="text"
              className="w-full bg-muted/30 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary transition-colors"
              value={form.whatsapp}
              onChange={e => setForm(f => ({ ...f, whatsapp: e.target.value }))}
              placeholder="06XXXXXXXX"
              data-testid="input-member-whatsapp"
            />
          </div>
          {/* Commission Rates — CRITICAL */}
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3">
            <p className="text-xs font-bold text-primary uppercase tracking-wider">💰 Taux de Commission Personnalisés</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">💼 Setup Fee (%)</label>
                <div className="relative">
                  <input
                    type="number" min="0" max="100" step="0.5"
                    className="w-full bg-background border border-primary/30 rounded-lg px-3 py-2.5 pr-8 text-sm font-bold text-primary outline-none focus:border-primary transition-colors"
                    value={form.setup_commission_pct}
                    onChange={e => setForm(f => ({ ...f, setup_commission_pct: Number(e.target.value) }))}
                    data-testid="input-member-setup-pct"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-primary text-xs font-bold pointer-events-none">%</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">≈ {setupPreview} DH sur 10K</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">🔄 Mensuel (%)</label>
                <div className="relative">
                  <input
                    type="number" min="0" max="100" step="0.5"
                    className="w-full bg-background border border-yellow-400/30 rounded-lg px-3 py-2.5 pr-8 text-sm font-bold text-yellow-400 outline-none focus:border-yellow-400 transition-colors"
                    value={form.monthly_commission_pct}
                    onChange={e => setForm(f => ({ ...f, monthly_commission_pct: Number(e.target.value) }))}
                    data-testid="input-member-monthly-pct"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-yellow-400 text-xs font-bold pointer-events-none">%</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">≈ {monthlyPreview} DH sur 1 800</p>
              </div>
            </div>
          </div>
          {/* Avatar colors */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Couleur avatar</label>
            <div className="flex flex-wrap gap-2">
              {AVATAR_COLORS.map(c => (
                <button
                  key={c}
                  className={`w-7 h-7 rounded-full transition-all ${form.avatar_color === c ? "ring-2 ring-white ring-offset-2 ring-offset-card scale-110" : "opacity-70 hover:opacity-100"}`}
                  style={{ background: c }}
                  onClick={() => setForm(f => ({ ...f, avatar_color: c }))}
                  data-testid={`btn-color-${c.replace("#", "")}`}
                />
              ))}
            </div>
          </div>
          {error && <p className="text-xs text-red-400 bg-red-400/10 rounded-lg p-2" data-testid="text-member-error">{error}</p>}
        </div>
        <div className="px-6 pb-6 flex gap-3">
          <button onClick={onClose} className="flex-1 bg-muted/30 hover:bg-muted/50 text-foreground rounded-lg py-2.5 text-sm font-medium transition-colors">
            Annuler
          </button>
          <button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            className="flex-[2] bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg py-2.5 text-sm font-semibold transition-colors disabled:opacity-60"
            data-testid="button-save-member"
          >
            {saveMutation.isPending ? "Sauvegarde…" : isEdit ? `✅ Enregistrer les modifications` : "➕ Ajouter le membre"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TeamPage() {
  const { toast } = useToast();
  const [showModal, setShowModal] = useState(false);
  const [editMember, setEditMember] = useState<TeamMember | null>(null);
  const [ratesModal, setRatesModal] = useState<{ member: TeamMember; setup: string; monthly: string } | null>(null);

  const updateRatesMutation = useMutation({
    mutationFn: async ({ id, setup, monthly }: { id: number; setup: number; monthly: number }) => {
      await apiRequest("PATCH", `/api/team/${id}/commission`, { setup_commission_pct: setup, monthly_commission_pct: monthly });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/team"] });
      setRatesModal(null);
      toast({ title: "✅ Taux mis à jour !" });
    },
    onError: () => toast({ title: "Erreur", variant: "destructive" }),
  });

  const { data: members = [], isLoading } = useQuery<TeamMember[]>({
    queryKey: ["/api/team"],
  });

  const { data: commissions = [] } = useQuery<Commission[]>({
    queryKey: ["/api/commissions"],
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/team/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/team"] });
      toast({ title: "Membre désactivé" });
    },
  });

  const payMutation = useMutation({
    mutationFn: (id: number) => apiRequest("PATCH", `/api/commissions/${id}/pay`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/commissions"] });
      toast({ title: "Commission marquée comme payée" });
    },
  });

  const activeMembers = members.filter(m => m.is_active);
  const totalPending = commissions.filter(c => c.status === "pending").reduce((s, c) => s + c.commission_amount, 0);
  const totalPaid = commissions.filter(c => c.status === "paid").reduce((s, c) => s + c.commission_amount, 0);

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      {(showModal || editMember) && (
        <MemberModal
          member={editMember}
          onClose={() => { setShowModal(false); setEditMember(null); }}
        />
      )}

      {ratesModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" data-testid="modal-member-rates">
          <div className="bg-card border border-primary/20 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h3 className="font-bold text-foreground mb-1">✏️ Taux de Commission</h3>
            <p className="text-xs text-muted-foreground mb-4">{ratesModal.member.name}</p>
            <div className="space-y-4 mb-5">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">💼 Setup Fee (%)</label>
                <input
                  type="number" min="0" max="100" step="0.5"
                  value={ratesModal.setup}
                  onChange={e => setRatesModal(r => r ? { ...r, setup: e.target.value } : null)}
                  className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                  data-testid="input-member-setup-rate"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">🔄 Abonnement Mensuel (%)</label>
                <input
                  type="number" min="0" max="100" step="0.5"
                  value={ratesModal.monthly}
                  onChange={e => setRatesModal(r => r ? { ...r, monthly: e.target.value } : null)}
                  className="w-full bg-background border border-border rounded-md px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                  data-testid="input-member-monthly-rate"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setRatesModal(null)} className="flex-1 bg-muted/30 hover:bg-muted/50 text-foreground rounded-lg py-2.5 text-sm font-medium transition-colors">
                Annuler
              </button>
              <button
                onClick={() => updateRatesMutation.mutate({ id: ratesModal.member.id, setup: parseFloat(ratesModal.setup), monthly: parseFloat(ratesModal.monthly) })}
                disabled={updateRatesMutation.isPending}
                className="flex-[2] bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg py-2.5 text-sm font-semibold transition-colors disabled:opacity-60"
                data-testid="button-save-member-rates"
              >
                {updateRatesMutation.isPending ? "Sauvegarde…" : "✅ Enregistrer"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Users className="w-6 h-6 text-primary" />
            PEXEK Team
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Gérer les membres, rôles et commissions</p>
        </div>
        <button
          onClick={() => { setEditMember(null); setShowModal(true); }}
          className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
          data-testid="button-add-member"
        >
          <Plus className="w-4 h-4" />
          Ajouter membre
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Membres actifs", value: activeMembers.length, icon: Users, color: "text-primary" },
          { label: "Deals closés", value: members.reduce((s, m) => s + m.closed_deals, 0), icon: CheckCircle, color: "text-emerald-400" },
          { label: "Commissions en attente", value: formatMAD(totalPending), icon: Clock, color: "text-amber-400" },
          { label: "Commissions payées", value: formatMAD(totalPaid), icon: DollarSign, color: "text-blue-400" },
        ].map((stat, i) => (
          <div key={i} className="bg-card border border-border rounded-xl p-4" data-testid={`stat-team-${i}`}>
            <div className="flex items-center gap-2 mb-2">
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
              <span className="text-xs text-muted-foreground">{stat.label}</span>
            </div>
            <p className="text-xl font-bold text-foreground">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">Membres de l'équipe</h2>
        </div>
        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Chargement…</div>
        ) : members.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Aucun membre pour l'instant</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  {["Membre", "Rôle", "Commission", "Leads assignés", "Deals closés", "Commission gagnée", "Statut", "Actions"].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {members.map(m => (
                  <tr key={m.id} className={`hover:bg-muted/20 transition-colors ${!m.is_active ? "opacity-50" : ""}`} data-testid={`row-member-${m.id}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-black shrink-0"
                          style={{ background: m.avatar_color }}
                        >
                          {m.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{m.name}</p>
                          <p className="text-xs text-muted-foreground">{m.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold border ${ROLE_COLORS[m.role] || ROLE_COLORS.closer}`}>
                        {ROLE_LABELS[m.role] || m.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs space-y-0.5">
                        <div>
                          <span className="text-primary font-bold">{m.setup_commission_pct ?? 15}%</span>
                          <span className="text-muted-foreground ml-1">setup</span>
                        </div>
                        <div>
                          <span className="text-yellow-400 font-semibold">{m.monthly_commission_pct ?? 10}%</span>
                          <span className="text-muted-foreground ml-1">mensuel</span>
                        </div>
                        {!m.is_admin && (
                          <button
                            onClick={() => setRatesModal({ member: m, setup: String(m.setup_commission_pct ?? 15), monthly: String(m.monthly_commission_pct ?? 10) })}
                            className="mt-1 px-2 py-0.5 text-xs rounded border transition-colors text-primary border-primary/30 hover:border-primary/60 hover:bg-primary/5"
                            data-testid={`button-edit-rates-${m.id}`}
                          >
                            ✏️ Modifier
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-foreground">{m.assigned_leads}</td>
                    <td className="px-4 py-3 text-foreground">{m.closed_deals}</td>
                    <td className="px-4 py-3">
                      <div>
                        <p className="text-amber-400 font-medium text-xs">{formatMAD(m.pending_commission)} en attente</p>
                        <p className="text-emerald-400 text-xs">{formatMAD(m.paid_commission)} payé</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${m.is_active ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"}`}>
                        {m.is_active ? "Actif" : "Inactif"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {!m.is_admin && (
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setEditMember(m)}
                            className="p-1.5 rounded hover:bg-muted/40 text-muted-foreground hover:text-foreground transition-colors"
                            title="Modifier"
                            data-testid={`button-edit-member-${m.id}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {m.is_active && (
                            <button
                              onClick={() => {
                                if (confirm(`Désactiver ${m.name} ?`)) deactivateMutation.mutate(m.id);
                              }}
                              className="p-1.5 rounded hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors"
                              title="Désactiver"
                              data-testid={`button-deactivate-member-${m.id}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {commissions.length > 0 && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-border">
            <h2 className="text-sm font-semibold text-foreground">💰 Log des Commissions</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  {["Membre", "Lead", "Deal", "Commission", "Statut", "Date", "Action"].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {commissions.map(c => (
                  <tr key={c.id} className="hover:bg-muted/20 transition-colors" data-testid={`row-commission-${c.id}`}>
                    <td className="px-4 py-3 font-medium text-foreground">{c.member_name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.lead_name}</td>
                    <td className="px-4 py-3 text-foreground">{formatMAD(c.deal_value)}</td>
                    <td className="px-4 py-3 font-semibold text-primary">{formatMAD(c.commission_amount)} ({c.commission_pct}%)</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${c.status === "paid" ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}`}>
                        {c.status === "paid" ? "Payé" : "En attente"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {c.paid_at ? new Date(c.paid_at).toLocaleDateString("fr-MA") : new Date(c.created_at).toLocaleDateString("fr-MA")}
                    </td>
                    <td className="px-4 py-3">
                      {c.status === "pending" && (
                        <button
                          onClick={() => payMutation.mutate(c.id)}
                          disabled={payMutation.isPending}
                          className="text-xs bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 px-2.5 py-1 rounded-lg transition-colors disabled:opacity-50"
                          data-testid={`button-pay-commission-${c.id}`}
                        >
                          Marquer payé
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
