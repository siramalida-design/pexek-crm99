import { useState, useRef, useEffect } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery, useMutation } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import Dashboard from "@/pages/Dashboard";
import Leads from "@/pages/Leads";
import HotLeads from "@/pages/HotLeads";
import Pipeline from "@/pages/Pipeline";
import ActivityPage from "@/pages/Activity";
import TeamPage from "@/pages/Team";
import CommissionPage from "@/pages/Commission";
import NotFound from "@/pages/not-found";
import type { Notification } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { formatRelative } from "@/lib/utils";

const currentUser = (() => {
  try { return JSON.parse(localStorage.getItem("pexek_user") || "null"); } catch { return null; }
})();

if (!localStorage.getItem("pexek_token")) {
  window.location.href = "/login.html";
}

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
    refetchInterval: 30000,
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markRead = useMutation({
    mutationFn: (id: number) => apiRequest("PATCH", `/api/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/notifications"] }),
  });

  const markAllRead = useMutation({
    mutationFn: () => apiRequest("PATCH", "/api/notifications/read-all"),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/notifications"] }),
  });

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} className="relative" data-testid="notification-bell">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
        data-testid="button-notification-bell"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" data-testid="notification-dot" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden" data-testid="notification-dropdown">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <span className="text-sm font-semibold">Notifications</span>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllRead.mutate()}
                className="text-xs text-primary hover:text-primary/80 transition-colors"
                data-testid="button-mark-all-read"
              >
                Mark all read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">No notifications yet</div>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-border/50">
              {notifications.map((n) => (
                <div
                  key={`notif-${n.id}`}
                  className={`px-4 py-3 cursor-pointer hover:bg-muted/30 transition-colors ${!n.isRead ? "bg-primary/5" : ""}`}
                  onClick={() => { if (!n.isRead) markRead.mutate(n.id); }}
                  data-testid={`notification-item-${n.id}`}
                >
                  <div className="flex items-start gap-2">
                    {!n.isRead && <span className="mt-1.5 w-2 h-2 bg-emerald-400 rounded-full shrink-0" />}
                    {n.isRead && <span className="mt-1.5 w-2 h-2 rounded-full shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground leading-snug">{n.message}</p>
                      {n.contactWhatsApp && (
                        <a
                          href={`https://wa.me/${n.contactWhatsApp.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300"
                          onClick={(e) => e.stopPropagation()}
                          data-testid={`link-wa-notif-${n.id}`}
                        >
                          📱 {n.contactWhatsApp}
                        </a>
                      )}
                      <p className="text-xs text-muted-foreground mt-0.5">{formatRelative(n.createdAt)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/leads" component={Leads} />
      <Route path="/hot-leads" component={HotLeads} />
      <Route path="/pipeline" component={Pipeline} />
      <Route path="/activity" component={ActivityPage} />
      <Route path="/commission" component={CommissionPage} />
      {currentUser?.is_admin && <Route path="/team" component={TeamPage} />}
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  const sidebarStyle = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3.5rem",
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="dark">
          <SidebarProvider style={sidebarStyle as React.CSSProperties}>
            <div className="flex h-screen w-full bg-background">
              <AppSidebar />
              <div className="flex flex-col flex-1 overflow-hidden">
                <header className="flex items-center gap-2 px-4 py-3 border-b border-border shrink-0">
                  <SidebarTrigger
                    className="text-muted-foreground"
                    data-testid="button-sidebar-toggle"
                  />
                  <div className="flex-1" />
                  <div className="flex items-center gap-3">
                    <NotificationBell />
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-400" />
                      <span className="text-xs text-muted-foreground">
                        {currentUser?.name || "PEXEK AI Agency"}
                      </span>
                      <button
                        onClick={() => {
                          localStorage.removeItem("pexek_token");
                          localStorage.removeItem("pexek_user");
                          window.location.href = "/login.html";
                        }}
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors px-1.5 py-0.5 rounded hover:bg-muted/40"
                        data-testid="button-logout"
                        title="Se déconnecter"
                      >
                        Logout
                      </button>
                    </div>
                  </div>
                </header>
                <main className="flex-1 overflow-hidden">
                  <Router />
                </main>
              </div>
            </div>
          </SidebarProvider>
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
