"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CalendarClock, Play, Plus, Trash2 } from "lucide-react";
import { apiFetchJson } from "@/lib/api-config";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

interface Schedule { id: string; name: string; reportType: string; frequency: string; deliveryEmail?: string; enabled: boolean; nextRunAt: string; lastStatus?: string }
interface BusinessAlert { id: string; severity: string; title: string; message: string }
interface GeneratedReport { id: string; name: string; reportType: string; filename: string; deliveryEmail?: string | null; deliveryStatus: string; deliveryError?: string | null; generatedAt: string; downloadUrl: string }

export function ReportManagementPanel() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [generatedReports, setGeneratedReports] = useState<GeneratedReport[]>([]);
  const [alerts, setAlerts] = useState<BusinessAlert[]>([]);
  const [name, setName] = useState("");
  const [reportType, setReportType] = useState("sales");
  const [frequency, setFrequency] = useState("weekly");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);

  const refresh = async () => {
    const [scheduleData, alertData, reportData] = await Promise.all([
      apiFetchJson<Schedule[]>("/api/reports/schedules"),
      apiFetchJson<{ alerts: BusinessAlert[] }>("/api/reports/alerts"),
      apiFetchJson<GeneratedReport[]>("/api/reports/runs"),
    ]);
    setSchedules(scheduleData);
    setAlerts(alertData.alerts);
    setGeneratedReports(reportData);
  };

  useEffect(() => { refresh().catch(() => toast.error("No se pudo cargar la gestión de reportes")); }, []);

  const createSchedule = async () => {
    if (name.trim().length < 3) return toast.error("Escribe un nombre de al menos 3 caracteres");
    setSaving(true);
    try {
      await apiFetchJson("/api/reports/schedules", { method: "POST", body: JSON.stringify({ name, reportType, frequency, deliveryEmail: email }) });
      setName("");
      await refresh();
      toast.success("Reporte programado");
    } finally { setSaving(false); }
  };

  const removeSchedule = async (id: string) => {
    await apiFetchJson(`/api/reports/schedules?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setSchedules((current) => current.filter((schedule) => schedule.id !== id));
  };

  const runSchedule = async (id: string) => {
    const report = await apiFetchJson<GeneratedReport>("/api/reports/schedules/run", { method: "POST", body: JSON.stringify({ id }) });
    await refresh();
    if (report.deliveryStatus === "email_failed") {
      toast.error(`Reporte generado, pero no se pudo enviar el correo. ${report.deliveryError ?? "El archivo queda disponible para descarga."}`);
    } else if (report.deliveryStatus === "delivered") {
      toast.success(`Reporte enviado a ${report.deliveryEmail ?? "la dirección configurada"}.`);
    } else {
      toast.success("Reporte generado y disponible para descargar.");
    }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><CalendarClock className="h-5 w-5" aria-hidden="true" />Reportes Programados</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div><Label htmlFor="schedule-name">Nombre</Label><Input id="schedule-name" name="schedule-name" autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} placeholder="Resumen semanal…" /></div>
            <div><Label htmlFor="schedule-type">Reporte</Label><Select value={reportType} onValueChange={setReportType}><SelectTrigger id="schedule-type"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="sales">Ventas</SelectItem><SelectItem value="web-sales">Ventas web</SelectItem><SelectItem value="financial">Financiero</SelectItem><SelectItem value="inventory">Inventario</SelectItem><SelectItem value="analytics">Analytics</SelectItem></SelectContent></Select></div>
            <div><Label htmlFor="schedule-frequency">Frecuencia</Label><Select value={frequency} onValueChange={setFrequency}><SelectTrigger id="schedule-frequency"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="daily">Diaria</SelectItem><SelectItem value="weekly">Semanal</SelectItem><SelectItem value="monthly">Mensual</SelectItem></SelectContent></Select></div>
            <div><Label htmlFor="schedule-email">Correo de envío</Label><Input id="schedule-email" name="schedule-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="equipo@empresa.com…" /></div>
          </div>
          <Button onClick={createSchedule} disabled={saving}><Plus className="mr-2 h-4 w-4" aria-hidden="true" />{saving ? "Programando…" : "Programar Reporte"}</Button>
          <div className="space-y-2" aria-live="polite">
            {schedules.length === 0 ? <p className="text-sm text-muted-foreground">Todavía no hay reportes programados.</p> : schedules.map((schedule) => (
              <div key={schedule.id} className="flex items-center justify-between gap-3 rounded-xl border p-3">
                <div className="min-w-0"><p className="truncate font-medium">{schedule.name}</p><p className="text-xs text-muted-foreground">{schedule.frequency} · próxima ejecución {new Intl.DateTimeFormat("es-BO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(schedule.nextRunAt))}</p></div>
                <div className="flex shrink-0"><Button size="icon" variant="ghost" aria-label={`Ejecutar ${schedule.name}`} onClick={() => runSchedule(schedule.id)}><Play className="h-4 w-4" aria-hidden="true" /></Button><Button size="icon" variant="ghost" aria-label={`Eliminar ${schedule.name}`} onClick={() => removeSchedule(schedule.id)}><Trash2 className="h-4 w-4" aria-hidden="true" /></Button></div>
              </div>
            ))}
          </div>
          <div className="space-y-2 border-t pt-4" aria-live="polite">
            <h3 className="font-medium">Reportes generados</h3>
            {generatedReports.length === 0 ? <p className="text-sm text-muted-foreground">Las ejecuciones aparecerán aquí.</p> : generatedReports.slice(0, 10).map((report) => (
              <div key={report.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{report.name}</p>
                  <p className="text-xs text-muted-foreground">{report.reportType} · {new Intl.DateTimeFormat("es-BO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(report.generatedAt))} · {report.deliveryStatus === "delivered" ? `Enviado a ${report.deliveryEmail}` : report.deliveryStatus === "email_failed" ? "Correo no enviado" : "Disponible para descargar"}</p>
                  {report.deliveryError ? <p className="text-xs text-destructive">{report.deliveryError}</p> : null}
                </div>
                <a className="shrink-0 text-sm font-medium underline underline-offset-4" download={report.filename} href={report.downloadUrl}>Descargar Excel</a>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="h-5 w-5" aria-hidden="true" />Alertas de Resultados</CardTitle></CardHeader>
        <CardContent className="space-y-2" aria-live="polite">
          {alerts.length === 0 ? <p className="text-sm text-muted-foreground">No se detectaron desviaciones importantes.</p> : alerts.map((alert) => <Alert key={alert.id} variant={alert.severity === "critical" ? "destructive" : "default"}><AlertTitle>{alert.title}</AlertTitle><AlertDescription>{alert.message}</AlertDescription></Alert>)}
        </CardContent>
      </Card>
    </div>
  );
}
