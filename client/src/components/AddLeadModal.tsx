import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { X, Plus, Loader2, User, UserCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { insertLeadSchema, LEAD_STATUSES, LEAD_SOURCES, type InsertLead } from "@shared/schema";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { STATUS_CONFIG, SOURCE_CONFIG, getScoreColor } from "@/lib/utils";

const addLeadFormSchema = insertLeadSchema.extend({
  closer_id: z.string().optional(),
  support_manager_id: z.string().optional(),
});
type AddLeadForm = z.infer<typeof addLeadFormSchema>;

interface TeamMember { id: number; name: string; role: string; avatar_color: string; }

interface AddLeadModalProps {
  open: boolean;
  onClose: () => void;
}

export function AddLeadModal({ open, onClose }: AddLeadModalProps) {
  const { toast } = useToast();
  const form = useForm<AddLeadForm>({
    resolver: zodResolver(addLeadFormSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      company: "",
      status: "new",
      source: "website",
      value: 0,
      score: 50,
      notes: "",
      closingScript: "",
      closer_id: "",
      support_manager_id: "",
    },
  });

  const scoreValue = form.watch("score");

  const { data: teamMembers = [] } = useQuery<TeamMember[]>({
    queryKey: ["/api/team/members"],
    enabled: open,
  });

  const mutation = useMutation({
    mutationFn: async (data: AddLeadForm) => {
      const payload: any = {
        name: data.name,
        email: data.email,
        phone: data.phone,
        company: data.company,
        status: data.status,
        source: data.source,
        value: data.value,
        score: data.score,
        notes: data.notes,
        closingScript: data.closingScript,
      };
      if (data.closer_id && data.closer_id !== "none") payload.closer_id = parseInt(data.closer_id);
      if (data.support_manager_id && data.support_manager_id !== "none") payload.support_manager_id = parseInt(data.support_manager_id);
      const res = await apiRequest("POST", "/api/leads/manual", payload);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activities"] });
      queryClient.invalidateQueries({ queryKey: ["/api/commission-dashboard"] });
      toast({ title: "✅ Lead ajouté avec succès" });
      form.reset();
      onClose();
    },
    onError: (err: any) => {
      toast({ title: err?.message || "Erreur lors de la création", variant: "destructive" });
    },
  });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl bg-card border-card-border max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
            <Plus className="w-5 h-5 text-primary" />
            Ajouter un Lead
          </DialogTitle>
          <DialogDescription className="sr-only">
            Remplissez les informations pour ajouter un nouveau lead.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit((d) => mutation.mutate(d))} className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-muted-foreground">Nom / Entreprise *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Café Atlas Agadir"
                        className="bg-background border-border"
                        data-testid="input-lead-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-muted-foreground">Email</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="email"
                        placeholder="contact@entreprise.ma"
                        className="bg-background border-border"
                        data-testid="input-lead-email"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-muted-foreground">Téléphone</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="+212 6 00 00 00 00"
                        className="bg-background border-border"
                        data-testid="input-lead-phone"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-muted-foreground">Ville / Secteur</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Agadir — Restaurant"
                        className="bg-background border-border"
                        data-testid="input-lead-company"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-muted-foreground">Statut</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-background border-border" data-testid="select-lead-status">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {LEAD_STATUSES.map((s) => (
                          <SelectItem key={`modal-status-${s}`} value={s}>
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${STATUS_CONFIG[s].dot}`} />
                              {STATUS_CONFIG[s].label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="source"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-muted-foreground">Source</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-background border-border" data-testid="select-lead-source">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {LEAD_SOURCES.map((s) => (
                          <SelectItem key={`modal-source-${s}`} value={s}>
                            {SOURCE_CONFIG[s].label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="value"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-muted-foreground">Valeur Deal (DH)</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="number"
                        min={0}
                        placeholder="25000"
                        className="bg-background border-border"
                        onChange={(e) => field.onChange(Number(e.target.value))}
                        data-testid="input-lead-value"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="score"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-muted-foreground">
                      Score:{" "}
                      <span className={`font-bold ${getScoreColor(scoreValue ?? 50)}`}>
                        {scoreValue ?? 50}
                      </span>
                    </FormLabel>
                    <FormControl>
                      <Slider
                        min={0}
                        max={100}
                        step={1}
                        value={[field.value ?? 50]}
                        onValueChange={(v) => field.onChange(v[0])}
                        className="mt-2"
                        data-testid="slider-lead-score"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Team Assignment */}
            <div className="grid grid-cols-2 gap-4 p-3 rounded-lg border border-border/50 bg-muted/10">
              <p className="col-span-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" /> Attribution de l'équipe
              </p>
              <FormField
                control={form.control}
                name="closer_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                      <UserCheck className="w-3 h-3 text-primary" /> Closer (Principal)
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger className="bg-background border-border" data-testid="select-closer">
                          <SelectValue placeholder="Sélectionner un closer" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">— Aucun —</SelectItem>
                        {teamMembers.map((m) => (
                          <SelectItem key={`closer-${m.id}`} value={String(m.id)}>
                            {m.name}
                            <span className="text-xs text-muted-foreground ml-1.5 capitalize">· {m.role}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="support_manager_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                      <UserCheck className="w-3 h-3 text-yellow-400" /> Support / Account Manager
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value || ""}>
                      <FormControl>
                        <SelectTrigger className="bg-background border-border" data-testid="select-support-manager">
                          <SelectValue placeholder="Sélectionner un support" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">— Aucun —</SelectItem>
                        {teamMembers.map((m) => (
                          <SelectItem key={`support-${m.id}`} value={String(m.id)}>
                            {m.name}
                            <span className="text-xs text-muted-foreground ml-1.5 capitalize">· {m.role}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium text-muted-foreground">Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Notes sur ce lead..."
                      className="bg-background border-border resize-none"
                      rows={3}
                      data-testid="textarea-lead-notes"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                data-testid="button-cancel-lead"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={mutation.isPending}
                data-testid="button-submit-lead"
              >
                {mutation.isPending ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Enregistrement...</>
                ) : (
                  <><Plus className="w-4 h-4 mr-2" /> Ajouter Lead</>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
