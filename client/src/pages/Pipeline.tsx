import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { KanbanSquare, GripVertical, ArrowRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { LeadDetailModal } from "@/components/LeadDetailModal";
import type { Lead, LeadStatus } from "@shared/schema";
import { LEAD_STATUSES } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  formatCurrency,
  STATUS_CONFIG,
  SOURCE_CONFIG,
  getScoreColor,
  getScoreBg,
} from "@/lib/utils";
import { cn } from "@/lib/utils";

const PIPELINE_STAGES: LeadStatus[] = [
  "new",
  "contacted",
  "qualified",
  "proposal",
  "negotiation",
  "closed_won",
  "closed_lost",
];

export default function Pipeline() {
  const { toast } = useToast();
  const [selectedLead, setSelectedLead] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<LeadStatus | null>(null);

  const { data: leads, isLoading } = useQuery<Lead[]>({
    queryKey: ["/api/leads"],
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: LeadStatus }) => {
      const res = await apiRequest("PATCH", `/api/leads/${id}/status`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
    },
    onError: () => toast({ title: "Failed to update status", variant: "destructive" }),
  });

  const getLeadsForStatus = (status: LeadStatus) =>
    (leads ?? []).filter((l) => l.status === status);

  const getColumnValue = (status: LeadStatus) =>
    getLeadsForStatus(status).reduce((sum, l) => sum + l.value, 0);

  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    setDraggingId(leadId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, status: LeadStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverStatus(status);
  };

  const handleDrop = (e: React.DragEvent, status: LeadStatus) => {
    e.preventDefault();
    if (draggingId) {
      const lead = leads?.find((l) => l.id === draggingId);
      if (lead && lead.status !== status) {
        statusMutation.mutate({ id: draggingId, status });
      }
    }
    setDraggingId(null);
    setDragOverStatus(null);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverStatus(null);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="px-6 py-5 border-b border-border">
        <div className="flex items-center gap-2.5">
          <KanbanSquare className="w-5 h-5 text-primary" />
          <div>
            <h1 className="text-xl font-bold text-foreground">Pipeline</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Drag and drop leads across stages to update their status
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <div className="flex gap-3 p-5 h-full" style={{ minWidth: "max-content" }}>
          {PIPELINE_STAGES.map((status) => {
            const cfg = STATUS_CONFIG[status];
            const columnLeads = getLeadsForStatus(status);
            const isOver = dragOverStatus === status;

            return (
              <div
                key={`pipeline-col-${status}`}
                className={cn(
                  "flex flex-col w-64 rounded-lg border transition-colors",
                  isOver ? "border-primary/50 bg-primary/5" : "border-border bg-card/50"
                )}
                onDragOver={(e) => handleDragOver(e, status)}
                onDrop={(e) => handleDrop(e, status)}
                onDragLeave={() => setDragOverStatus(null)}
                data-testid={`column-pipeline-${status}`}
              >
                <div className="px-3 py-3 border-b border-border/50 shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.dot}`} />
                      <span className="text-xs font-semibold">{cfg.label}</span>
                    </div>
                    <span className="text-xs font-bold bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                      {columnLeads.length}
                    </span>
                  </div>
                  <p className={cn("text-xs font-medium mt-1", cfg.color)}>
                    {formatCurrency(getColumnValue(status))}
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-2">
                  {isLoading ? (
                    [...Array(2)].map((_, i) => (
                      <Skeleton key={`skeleton-card-${status}-${i}`} className="h-24 w-full rounded-md" />
                    ))
                  ) : columnLeads.length === 0 ? (
                    <div className={cn(
                      "flex items-center justify-center h-20 rounded-md border-2 border-dashed text-xs text-muted-foreground/50 transition-colors",
                      isOver ? "border-primary/40 text-primary/50" : "border-border/30"
                    )}>
                      Drop here
                    </div>
                  ) : (
                    columnLeads.map((lead, i) => (
                      <div
                        key={`pipeline-lead-${lead.id || i}`}
                        draggable
                        onDragStart={(e) => handleDragStart(e, lead.id)}
                        onDragEnd={handleDragEnd}
                        className={cn(
                          "group rounded-md border bg-card p-3 cursor-grab active:cursor-grabbing transition-all select-none",
                          draggingId === lead.id
                            ? "opacity-40 scale-95 border-primary/30"
                            : "border-card-border hover:border-primary/30"
                        )}
                        onClick={() => setSelectedLead(lead.id)}
                        data-testid={`card-pipeline-lead-${lead.id}`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <GripVertical className="w-3 h-3 text-muted-foreground/30 group-hover:text-muted-foreground/60 shrink-0 transition-colors" />
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate">{lead.name}</p>
                              <p className="text-xs text-muted-foreground truncate">{lead.company || lead.email}</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mb-2">
                          <div className="relative flex-1 h-1 bg-muted rounded-full overflow-hidden">
                            <div
                              className={`absolute left-0 top-0 h-full rounded-full ${getScoreBg(lead.score)}`}
                              style={{ width: `${lead.score}%` }}
                            />
                          </div>
                          <span className={`text-xs font-bold ${getScoreColor(lead.score)}`}>{lead.score}</span>
                        </div>
                        {lead.packageName && (
                          <div className="mb-1.5">
                            {(() => {
                              const n = lead.packageName.toLowerCase();
                              const cls = n.includes("starter") ? "text-blue-400 bg-blue-400/10 border-blue-400/20"
                                : n.includes("business") ? "text-emerald-400 bg-emerald-400/10 border-emerald-400/20"
                                : n.includes("enterprise") ? "text-purple-400 bg-purple-400/10 border-purple-400/20"
                                : "text-amber-400 bg-amber-400/10 border-amber-400/20";
                              return <span className={`text-xs font-semibold px-1.5 py-0.5 rounded border ${cls}`} data-testid={`badge-pkg-lead-${lead.id}`}>{lead.packageName}</span>;
                            })()}
                          </div>
                        )}
                        {/* Closer / Support badges */}
                        {(lead.closerName || lead.supportManagerName) && (
                          <div className="flex flex-wrap gap-1 mb-1.5">
                            {lead.closerName && (
                              <span className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-medium" data-testid={`badge-closer-card-${lead.id}`}>
                                🎯 {lead.closerName}
                              </span>
                            )}
                            {lead.supportManagerName && (
                              <span className="text-xs px-1.5 py-0.5 rounded bg-yellow-400/10 text-yellow-400 border border-yellow-400/20 font-medium" data-testid={`badge-support-card-${lead.id}`}>
                                🤝 {lead.supportManagerName}
                              </span>
                            )}
                          </div>
                        )}
                        <div className="flex items-center justify-between">
                          <span className={`text-xs font-semibold text-emerald-400`}>
                            {formatCurrency(lead.value)}
                          </span>
                          <span className={`text-xs ${SOURCE_CONFIG[lead.source].color}`}>
                            {SOURCE_CONFIG[lead.source].label}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <LeadDetailModal leadId={selectedLead} onClose={() => setSelectedLead(null)} />
    </div>
  );
}
