import { useQuery } from "@tanstack/react-query";
import { Activity as ActivityIcon, ArrowRight, Clock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { Activity } from "@shared/schema";
import { formatRelative, formatDate } from "@/lib/utils";

const ACTION_ICONS: Record<string, { color: string; dot: string }> = {
  "Lead Created": { color: "text-blue-400", dot: "bg-blue-400" },
  "Status Updated": { color: "text-amber-400", dot: "bg-amber-400" },
  default: { color: "text-muted-foreground", dot: "bg-muted-foreground" },
};

export default function ActivityPage() {
  const { data: activities, isLoading } = useQuery<Activity[]>({
    queryKey: ["/api/activities"],
  });

  const grouped: Record<string, Activity[]> = {};
  for (const a of activities ?? []) {
    const day = new Date(a.createdAt).toDateString();
    if (!grouped[day]) grouped[day] = [];
    grouped[day].push(a);
  }

  return (
    <div className="flex flex-col h-full overflow-auto">
      <div className="px-6 py-5 border-b border-border">
        <div className="flex items-center gap-2.5">
          <ActivityIcon className="w-5 h-5 text-primary" />
          <div>
            <h1 className="text-xl font-bold text-foreground">Activity Log</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Full history of all CRM actions
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 p-6 max-w-2xl mx-auto w-full">
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(8)].map((_, i) => <Skeleton key={`skeleton-activity-${i}`} className="h-16 w-full rounded-md" />)}
          </div>
        ) : !activities?.length ? (
          <div className="flex flex-col items-center justify-center py-24">
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mb-4">
              <ActivityIcon className="w-7 h-7 text-muted-foreground/40" />
            </div>
            <p className="text-sm font-medium text-muted-foreground">No activity yet</p>
            <p className="text-xs text-muted-foreground/70 mt-1">Activity will appear here as you manage leads</p>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(grouped).filter(([day]) => day && day !== "Invalid Date").map(([day, items], gi) => (
              <div key={`day-${day || gi}`}>
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {new Date(day).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                  </span>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs text-muted-foreground/60">{items.length} events</span>
                </div>

                <div className="space-y-0 relative">
                  <div className="absolute left-3.5 top-0 bottom-0 w-px bg-border/50" />
                  {items.map((activity, ai) => {
                    const iconCfg = ACTION_ICONS[activity.action] ?? ACTION_ICONS.default;
                    return (
                      <div
                        key={`activity-${activity.id || ai}`}
                        className="relative flex items-start gap-4 pl-8 py-3"
                        data-testid={`row-activity-${activity.id}`}
                      >
                        <div className={`absolute left-2 top-4 w-3 h-3 rounded-full border-2 border-background ${iconCfg.dot} shrink-0`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className={`text-sm font-semibold ${iconCfg.color}`}>{activity.action}</span>
                            <ArrowRight className="w-3 h-3 text-muted-foreground/50 shrink-0" />
                            <span className="text-sm font-medium text-foreground/80 truncate">{activity.leadName}</span>
                          </div>
                          {activity.details && (
                            <p className="text-xs text-muted-foreground mt-0.5">{activity.details}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Clock className="w-3 h-3 text-muted-foreground/50" />
                          <span className="text-xs text-muted-foreground/70">{formatRelative(activity.createdAt)}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
