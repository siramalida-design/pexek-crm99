import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Flame, TrendingUp, Award, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { LeadDetailModal } from "@/components/LeadDetailModal";
import type { Lead } from "@shared/schema";
import {
  formatCurrency,
  formatDate,
  STATUS_CONFIG,
  SOURCE_CONFIG,
  getScoreColor,
  getScoreBg,
} from "@/lib/utils";
import { cn } from "@/lib/utils";

export default function HotLeads() {
  const [selectedLead, setSelectedLead] = useState<string | null>(null);

  const { data: leads, isLoading } = useQuery<Lead[]>({
    queryKey: ["/api/leads/hot"],
  });

  const topLead = leads?.[0];

  return (
    <div className="flex flex-col h-full overflow-auto">
      <div className="px-6 py-5 border-b border-border">
        <div className="flex items-center gap-2.5">
          <Flame className="w-5 h-5 text-orange-400" />
          <div>
            <h1 className="text-xl font-bold text-foreground">Hot Leads</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Leads with a score of 70 or higher — close these first
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 p-6 space-y-5 overflow-auto">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => <Skeleton key={`skeleton-hot-${i}`} className="h-56 w-full rounded-lg" />)}
          </div>
        ) : leads?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="w-16 h-16 rounded-full bg-orange-500/10 flex items-center justify-center mb-4">
              <Flame className="w-8 h-8 text-orange-400/50" />
            </div>
            <p className="text-sm font-medium text-muted-foreground">No hot leads yet</p>
            <p className="text-xs text-muted-foreground/70 mt-1">
              Leads with a score of 70+ will appear here
            </p>
          </div>
        ) : (
          <>
            {topLead && (
              <div
                className="rounded-lg border border-orange-500/30 bg-gradient-to-br from-orange-500/10 via-card to-card p-5 cursor-pointer hover-elevate"
                onClick={() => setSelectedLead(topLead.id)}
                data-testid={`card-hot-lead-featured-${topLead.id}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="flex items-center justify-center w-14 h-14 rounded-full bg-primary/20 text-primary text-xl font-bold">
                        {topLead.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                      </div>
                      <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-orange-500 flex items-center justify-center">
                        <Flame className="w-3 h-3 text-white" />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-orange-400" />
                        <span className="text-xs font-semibold text-orange-400 uppercase tracking-wider">Top Lead</span>
                      </div>
                      <h2 className="text-xl font-bold mt-0.5" data-testid={`text-hot-lead-name-${topLead.id}`}>{topLead.name}</h2>
                      <p className="text-sm text-muted-foreground">{topLead.company}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-3xl font-bold text-emerald-400">{formatCurrency(topLead.value)}</p>
                    <div className="flex items-center gap-2 justify-end mt-1.5">
                      <div className="relative w-24 h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`absolute left-0 top-0 h-full rounded-full ${getScoreBg(topLead.score)}`}
                          style={{ width: `${topLead.score}%` }}
                        />
                      </div>
                      <span className={`text-base font-bold ${getScoreColor(topLead.score)}`}>{topLead.score}</span>
                    </div>
                  </div>
                </div>

                {topLead.closingScript && (
                  <div className="mt-4 p-3.5 rounded-md bg-primary/5 border border-primary/20">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Closing Script</p>
                    <p className="text-sm text-foreground/80 italic leading-relaxed">
                      "{topLead.closingScript.slice(0, 200)}{topLead.closingScript.length > 200 ? "..." : ""}"
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-4 mt-4">
                  <span className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium",
                    STATUS_CONFIG[topLead.status].bg,
                    STATUS_CONFIG[topLead.status].color
                  )}>
                    <span className={`w-1.5 h-1.5 rounded-full ${STATUS_CONFIG[topLead.status].dot}`} />
                    {STATUS_CONFIG[topLead.status].label}
                  </span>
                  <span className={`text-xs ${SOURCE_CONFIG[topLead.source].color}`}>
                    via {SOURCE_CONFIG[topLead.source].label}
                  </span>
                  <span className="text-xs text-muted-foreground ml-auto">Added {formatDate(topLead.createdAt)}</span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {leads?.slice(1).map((lead, i) => (
                <Card
                  key={`hot-lead-${lead.id || i}`}
                  className="bg-card border-card-border cursor-pointer hover-elevate transition-all"
                  onClick={() => setSelectedLead(lead.id)}
                  data-testid={`card-hot-lead-${lead.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/15 text-primary text-sm font-bold shrink-0">
                          {lead.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold truncate">{lead.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{lead.company || lead.email}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-emerald-400">{formatCurrency(lead.value)}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mb-3">
                      <div className="relative flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`absolute left-0 top-0 h-full rounded-full transition-all ${getScoreBg(lead.score)}`}
                          style={{ width: `${lead.score}%` }}
                        />
                      </div>
                      <span className={`text-sm font-bold shrink-0 ${getScoreColor(lead.score)}`}>{lead.score}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className={cn(
                        "inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium",
                        STATUS_CONFIG[lead.status].bg,
                        STATUS_CONFIG[lead.status].color
                      )}>
                        <span className={`w-1.5 h-1.5 rounded-full ${STATUS_CONFIG[lead.status].dot}`} />
                        {STATUS_CONFIG[lead.status].label}
                      </span>
                      <span className={`text-xs ${SOURCE_CONFIG[lead.source].color}`}>
                        {SOURCE_CONFIG[lead.source].label}
                      </span>
                    </div>

                    {lead.closingScript && (
                      <div className="mt-3 p-2.5 rounded bg-primary/5 border border-primary/15">
                        <p className="text-xs text-foreground/70 italic leading-relaxed line-clamp-2">
                          "{lead.closingScript.slice(0, 120)}..."
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>

      <LeadDetailModal leadId={selectedLead} onClose={() => setSelectedLead(null)} />
    </div>
  );
}
