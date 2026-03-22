import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Users,
  Flame,
  KanbanSquare,
  Activity,
  TrendingUp,
  Download,
  UserCog,
  DollarSign,
  Plus,
  X,
  Loader2,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const currentUser = (() => {
  try { return JSON.parse(localStorage.getItem("pexek_user") || "null"); } catch { return null; }
})();

const baseNavItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "All Leads", url: "/leads", icon: Users },
  { title: "Hot Leads", url: "/hot-leads", icon: Flame },
  { title: "Pipeline", url: "/pipeline", icon: KanbanSquare },
  { title: "Activity", url: "/activity", icon: Activity },
  { title: "Commission", url: "/commission", icon: DollarSign },
];

const adminNavItems = [
  { title: "Team", url: "/team", icon: UserCog },
];

const navItems = currentUser?.is_admin
  ? [...baseNavItems, ...adminNavItems]
  : baseNavItems;

const NICHES = [
  "Restaurant & Food Service", "Real Estate & Property", "Medical & Healthcare",
  "Hotel & Hospitality", "E-commerce & Retail", "Beauty & Wellness",
  "Automotive Services", "Education & Training", "Fitness & Sports",
  "Online Marketplace", "Other",
];
const CITIES = ["Agadir", "Casablanca", "Rabat", "Marrakech", "Tanger", "Fès", "Inzegane", "Tiznit", "Other"];

function AddLeadModal({ onClose }: { onClose: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ name: "", niche: "", city: "Agadir", website: "", contact_person: "", contact_whatsapp: "", notes: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!form.name.trim()) { setError("Le nom du business est requis"); return; }
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest("POST", "/api/leads/manual", form);
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Erreur lors de l'ajout"); return; }
      toast({ title: "✅ Lead ajouté et claimed!" });
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/audit-leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      onClose();
    } catch (e: any) {
      setError("Erreur: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const field = (label: string, id: keyof typeof form, placeholder?: string, type?: string) => (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: "#8ab09a" }}>{label}</label>
      <input
        type={type || "text"}
        placeholder={placeholder}
        value={form[id]}
        onChange={e => setForm(f => ({ ...f, [id]: e.target.value }))}
        className="w-full rounded-lg px-3 py-2.5 text-sm outline-none transition-colors"
        style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(0,229,160,0.2)", color: "#f0fff8", fontFamily: "DM Sans, sans-serif" }}
        onFocus={e => e.target.style.borderColor = "#00e5a0"}
        onBlur={e => e.target.style.borderColor = "rgba(0,229,160,0.2)"}
        data-testid={`input-add-lead-${id}`}
      />
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl"
        style={{ background: "#0d1f18", border: "1px solid rgba(0,229,160,0.2)" }}
        data-testid="modal-add-lead"
      >
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: "1px solid rgba(0,229,160,0.1)", background: "rgba(0,229,160,0.05)" }}
        >
          <div>
            <h3 className="font-bold text-base" style={{ color: "#f0fff8", fontFamily: "Syne, sans-serif" }}>➕ Ajouter un Lead</h3>
            <p className="text-xs mt-0.5" style={{ color: "#5a8070" }}>Lead automatiquement assigné à vous</p>
          </div>
          <button
            onClick={onClose}
            className="flex items-center justify-center w-7 h-7 rounded-full transition-colors hover:bg-white/10"
            style={{ color: "#5a8070" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">{field("🏢 Nom du Business *", "name", "Ex: Café Atlas Agadir")}</div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: "#8ab09a" }}>🎯 Niche</label>
              <select
                value={form.niche}
                onChange={e => setForm(f => ({ ...f, niche: e.target.value }))}
                className="w-full rounded-lg px-3 py-2.5 text-sm outline-none"
                style={{ background: "#0d1f18", border: "1px solid rgba(0,229,160,0.2)", color: "#f0fff8" }}
                data-testid="select-add-lead-niche"
              >
                <option value="">Sélectionner...</option>
                {NICHES.map(n => <option key={n}>{n}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: "#8ab09a" }}>📍 Ville</label>
              <select
                value={form.city}
                onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                className="w-full rounded-lg px-3 py-2.5 text-sm outline-none"
                style={{ background: "#0d1f18", border: "1px solid rgba(0,229,160,0.2)", color: "#f0fff8" }}
                data-testid="select-add-lead-city"
              >
                {CITIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>

            {field("🌐 Website", "website", "exemple.ma")}
            {field("👤 Contact Person", "contact_person", "Nom du responsable")}
            <div className="col-span-2">{field("📱 WhatsApp Contact", "contact_whatsapp", "06XXXXXXXX")}</div>

            <div className="col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: "#8ab09a" }}>📝 Notes</label>
              <textarea
                value={form.notes}
                onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                rows={3}
                placeholder="Contexte du lead, comment vous l'avez trouvé..."
                className="w-full rounded-lg px-3 py-2.5 text-sm outline-none resize-vertical"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(0,229,160,0.2)", color: "#f0fff8" }}
                data-testid="textarea-add-lead-notes"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg px-4 py-2.5 text-sm" style={{ background: "rgba(255,85,51,0.1)", border: "1px solid rgba(255,85,51,0.3)", color: "#ff5533" }}>
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
              style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.1)", color: "#5a8070" }}
            >
              Annuler
            </button>
            <button
              onClick={submit}
              disabled={loading}
              className="flex-[2] px-4 py-2.5 rounded-lg text-sm font-bold transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              style={{ background: "#00e5a0", color: "#060d0a" }}
              data-testid="button-submit-add-lead"
            >
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Ajout...</> : "✅ Ajouter & Claim"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppSidebar() {
  const [location] = useLocation();
  const [showAddLead, setShowAddLead] = useState(false);

  return (
    <>
      {showAddLead && <AddLeadModal onClose={() => setShowAddLead(false)} />}

      <Sidebar>
        <SidebarHeader className="px-4 py-5 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary">
              <TrendingUp className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <p className="font-bold text-sm text-sidebar-foreground tracking-wide">PEXEK AI</p>
              <p className="text-xs text-muted-foreground">Agency CRM</p>
            </div>
          </div>
        </SidebarHeader>

        <SidebarContent className="px-2 py-3">
          {/* Action Buttons */}
          <div className="px-1 mb-3 space-y-2">
            <a
              href="/audit.html"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-extrabold relative overflow-hidden transition-all duration-200"
              style={{
                background: "linear-gradient(135deg, #00e5a0, #00c98d)",
                color: "#060d0a",
                boxShadow: "0 4px 20px rgba(0,229,160,0.3)",
                textDecoration: "none",
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)";
                (e.currentTarget as HTMLElement).style.boxShadow = "0 8px 30px rgba(0,229,160,0.4)";
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.transform = "none";
                (e.currentTarget as HTMLElement).style.boxShadow = "0 4px 20px rgba(0,229,160,0.3)";
              }}
              data-testid="link-nouveau-audit"
            >
              <span
                className="absolute inset-0 rounded-xl"
                style={{ background: "rgba(255,255,255,0.1)", animation: "auditPulse 2s infinite" }}
              />
              🚀 <span>Nouveau Audit</span>
            </a>

            <button
              onClick={() => setShowAddLead(true)}
              className="flex items-center justify-center gap-2 w-full rounded-xl px-3 py-2 text-xs font-bold transition-colors hover:bg-primary/10"
              style={{ background: "transparent", border: "1px solid rgba(0,229,160,0.3)", color: "#00e5a0" }}
              data-testid="button-add-lead-sidebar"
            >
              <Plus className="w-3.5 h-3.5" /> Ajouter Lead
            </button>
          </div>

          <SidebarGroup>
            <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 mb-1">
              Navigation
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {navItems.map((item) => {
                  const isActive = location === item.url;
                  return (
                    <SidebarMenuItem key={`nav-item-${item.title}`}>
                      <SidebarMenuButton
                        asChild
                        data-active={isActive}
                        className={cn(
                          "rounded-md h-9 px-3 text-sm font-medium transition-colors",
                          isActive
                            ? "bg-sidebar-accent text-sidebar-accent-foreground"
                            : "text-sidebar-foreground/70"
                        )}
                        data-testid={`nav-${item.title.toLowerCase().replace(" ", "-")}`}
                      >
                        <Link href={item.url}>
                          <item.icon className="w-4 h-4 shrink-0" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="px-4 py-4 border-t border-sidebar-border">
          <a
            href="/api/export/csv"
            download
            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-sidebar-foreground transition-colors"
            data-testid="link-export-csv"
          >
            <Download className="w-3.5 h-3.5" />
            Export Leads CSV
          </a>
          <p className="text-xs text-muted-foreground/50 mt-3">v1.0.0 · PEXEK AI Agency</p>
        </SidebarFooter>
      </Sidebar>

      <style>{`
        @keyframes auditPulse {
          0% { transform: scale(1); opacity: 0.5; }
          50% { transform: scale(1.05); opacity: 0; }
          100% { transform: scale(1.1); opacity: 0; }
        }
      `}</style>
    </>
  );
}
