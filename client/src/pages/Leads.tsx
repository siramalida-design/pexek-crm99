import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Plus,
  Filter,
  Download,
  Users,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { Lead } from "@shared/schema";
import { LEAD_STATUSES, LEAD_SOURCES } from "@shared/schema";
import { AddLeadModal } from "@/components/AddLeadModal";
import { LeadDetailModal } from "@/components/LeadDetailModal";
import {
  formatCurrency,
  formatDate,
  STATUS_CONFIG,
  SOURCE_CONFIG,
  getScoreColor,
  getScoreBg,
} from "@/lib/utils";
import { cn } from "@/lib/utils";

const currentUser = (() => {
  try { return JSON.parse(localStorage.getItem("pexek_user") || "null"); } catch { return null; }
})();
const isAdmin = !!(currentUser?.is_admin === 1 || currentUser?.is_admin === true || currentUser?.role === "admin");

export default function Leads() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<string | null>(null);
  const [sortField, setSortField] = useState<"createdAt" | "value" | "score" | "name">("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const params = new URLSearchParams();
  if (statusFilter !== "all") params.set("status", statusFilter);
  if (sourceFilter !== "all") params.set("source", sourceFilter);
  if (search) params.set("search", search);

  const queryString = params.toString();
  const queryKey = queryString ? `/api/leads?${queryString}` : "/api/leads";

  const { data: leads, isLoading } = useQuery<Lead[]>({
    queryKey: [queryKey],
  });

  const sorted = [...(leads ?? [])].sort((a, b) => {
    let aVal: any = a[sortField];
    let bVal: any = b[sortField];
    if (sortDir === "asc") return aVal > bVal ? 1 : -1;
    return aVal < bVal ? 1 : -1;
  });

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortField(field); setSortDir("desc"); }
  };

  const SortIcon = ({ field }: { field: typeof sortField }) =>
    sortField === field ? (
      sortDir === "desc" ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />
    ) : (
      <ChevronDown className="w-3 h-3 opacity-30" />
    );

  return (
    <div className="flex flex-col h-full overflow-auto">
      <div className="px-6 py-5 border-b border-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">All Leads</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isLoading ? "Loading..." : `${leads?.length ?? 0} leads total`}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {isAdmin && (
            <a href="/api/export/csv" download>
              <Button variant="outline" size="sm" data-testid="button-export-csv">
                <Download className="w-3.5 h-3.5 mr-1.5" />
                Export CSV
              </Button>
            </a>
          )}
          {isAdmin && (
            <Button onClick={() => setAddOpen(true)} data-testid="button-add-lead">
              <Plus className="w-4 h-4 mr-1.5" />
              Add Lead
            </Button>
          )}
        </div>
      </div>

      <div className="px-6 py-3 border-b border-border flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search by name, email, or company..."
            className="pl-9 bg-background border-border"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-search-leads"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40 bg-background border-border" data-testid="select-filter-status">
            <Filter className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {LEAD_STATUSES.map((s) => (
              <SelectItem key={`status-filter-${s}`} value={s}>
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${STATUS_CONFIG[s].dot}`} />
                  {STATUS_CONFIG[s].label}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sourceFilter} onValueChange={setSourceFilter}>
          <SelectTrigger className="w-36 bg-background border-border" data-testid="select-filter-source">
            <SelectValue placeholder="Source" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sources</SelectItem>
            {LEAD_SOURCES.map((s) => (
              <SelectItem key={`source-filter-${s}`} value={s}>
                {SOURCE_CONFIG[s].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex-1 overflow-auto">
        {isLoading ? (
          <div className="p-6 space-y-2">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={`skeleton-row-${i}`} className="h-14 w-full rounded-md" />
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Users className="w-12 h-12 text-muted-foreground/30 mb-3" />
            <p className="text-sm font-medium text-muted-foreground">No leads found</p>
            <p className="text-xs text-muted-foreground/70 mt-1">Try adjusting your filters or add a new lead</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <button
                    className="flex items-center gap-1"
                    onClick={() => toggleSort("name")}
                    data-testid="sort-name"
                  >
                    Name <SortIcon field="name" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">
                  Company
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Status
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">
                  Source
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <button className="flex items-center gap-1" onClick={() => toggleSort("value")} data-testid="sort-value">
                    Value <SortIcon field="value" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <button className="flex items-center gap-1" onClick={() => toggleSort("score")} data-testid="sort-score">
                    Score <SortIcon field="score" />
                  </button>
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden xl:table-cell">
                  Équipe
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden xl:table-cell">
                  <button className="flex items-center gap-1" onClick={() => toggleSort("createdAt")} data-testid="sort-date">
                    Ajouté <SortIcon field="createdAt" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((lead, i) => (
                <tr
                  key={`lead-${lead.id || i}`}
                  className="border-b border-border/50 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => setSelectedLead(lead.id)}
                  data-testid={`row-lead-${lead.id}`}
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/15 text-primary text-xs font-bold shrink-0">
                        {lead.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold truncate max-w-36">{lead.name}</p>
                        <p className="text-xs text-muted-foreground truncate max-w-36">{lead.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 hidden md:table-cell text-muted-foreground">
                    {lead.company || "—"}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap",
                        STATUS_CONFIG[lead.status].bg,
                        STATUS_CONFIG[lead.status].color
                      )}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_CONFIG[lead.status].dot}`} />
                      {STATUS_CONFIG[lead.status].label}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 hidden lg:table-cell">
                    <span className={`text-xs ${SOURCE_CONFIG[lead.source].color}`}>
                      {SOURCE_CONFIG[lead.source].label}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-emerald-400 text-sm">{formatCurrency(lead.value)}</div>
                    {lead.packageName && (() => {
                      const n = lead.packageName.toLowerCase();
                      const cls = n.includes("starter") ? "text-blue-400 bg-blue-400/8 border-blue-400/20"
                        : n.includes("business") ? "text-emerald-400 bg-emerald-400/8 border-emerald-400/20"
                        : n.includes("enterprise") ? "text-purple-400 bg-purple-400/8 border-purple-400/20"
                        : "text-amber-400 bg-amber-400/8 border-amber-400/20";
                      return <span className={`mt-1 inline-block text-xs font-semibold px-1.5 py-0.5 rounded border ${cls}`} data-testid={`badge-pkg-row-${lead.id}`}>{lead.packageName}</span>;
                    })()}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="relative w-12 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`absolute left-0 top-0 h-full rounded-full ${getScoreBg(lead.score)}`}
                          style={{ width: `${lead.score}%` }}
                        />
                      </div>
                      <span className={`text-xs font-bold ${getScoreColor(lead.score)}`}>{lead.score}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 hidden xl:table-cell">
                    <div className="flex flex-col gap-1">
                      {lead.closerName && (
                        <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-medium inline-flex items-center gap-1 w-fit" data-testid={`badge-closer-row-${lead.id}`}>
                          🎯 {lead.closerName}
                        </span>
                      )}
                      {lead.supportManagerName && (
                        <span className="text-xs px-1.5 py-0.5 rounded bg-yellow-400/10 text-yellow-400 border border-yellow-400/20 font-medium inline-flex items-center gap-1 w-fit" data-testid={`badge-support-row-${lead.id}`}>
                          🤝 {lead.supportManagerName}
                        </span>
                      )}
                      {!lead.closerName && !lead.supportManagerName && <span className="text-xs text-muted-foreground/50">—</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 hidden xl:table-cell text-xs text-muted-foreground">
                    {formatDate(lead.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <AddLeadModal open={addOpen} onClose={() => setAddOpen(false)} />
      <LeadDetailModal leadId={selectedLead} onClose={() => setSelectedLead(null)} />
    </div>
  );
}
