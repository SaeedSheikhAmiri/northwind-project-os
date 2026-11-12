import { useState } from "react";
import {
  ArrowDownToLine,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Gauge,
  ListChecks,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";
import { useI18n } from "../lib/i18n";
import { useApp } from "../lib/store";
import { fmtDate, fmtNumber, fmtPct } from "../lib/dates";
import {
  getMetrics,
  memberMap,
  projectApprovedPct,
  projectHealth,
  projectProgress,
} from "../lib/metrics";
import {
  Button,
  Card,
  PageBody,
  PageHeader,
  Panel,
  Progress,
  cx,
  useToast,
} from "../components/ui";
import { BarList, Donut, type Slice } from "../components/Charts";

const C = {
  brand: "#4a51c2",
  good: "#0d8f6e",
  warn: "#a9761a",
  bad: "#bc4458",
  info: "#3168c4",
  violet: "#6d50c9",
  faint: "#9ba1b3",
};

function download(name: string, mime: string, content: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Reports() {
  const { t, locale, dir } = useI18n();
  const { data } = useApp();
  const m = getMetrics(data);
  const members = memberMap(data);
  const { show, node } = useToast();
  const [generated, setGenerated] = useState(true);

  const n = (v: number) => fmtNumber(v, locale);
  const today = fmtDate(new Date().toISOString(), locale, "long");

  const taskSlices: Slice[] = [
    { label: t("task.completed"), value: m.taskCounts.completed, color: C.good },
    { label: t("task.inProgress"), value: m.taskCounts.in_progress, color: C.info },
    { label: t("task.todo"), value: m.taskCounts.todo, color: C.faint },
    { label: t("task.blocked"), value: m.taskCounts.blocked, color: C.bad },
  ];

  const projectSlices: Slice[] = [
    { label: t("status.active"), value: m.projectCounts.active, color: C.info },
    { label: t("status.planning"), value: m.projectCounts.planning, color: C.violet },
    { label: t("status.onHold"), value: m.projectCounts.on_hold, color: C.warn },
    { label: t("status.completed"), value: m.projectCounts.completed, color: C.good },
  ];

  const impactItems = [
    { label: t("priority.high"), value: m.blockersByImpact.high, color: C.bad },
    { label: t("priority.medium"), value: m.blockersByImpact.medium, color: C.warn },
    { label: t("priority.low"), value: m.blockersByImpact.low, color: C.info },
  ];

  const workloadItems = m.workload.map((w) => ({
    label: w.member.name,
    value: w.open,
    color: w.member.color,
  }));

  const activeProjects = data.projects.filter((p) => p.status !== "completed");
  const avgReady = activeProjects.length
    ? Math.round(activeProjects.reduce((s, p) => s + projectApprovedPct(data, p), 0) / activeProjects.length)
    : 0;

  const reportRows = data.projects.map((p) => ({
    name: p.name,
    status: t(
      p.status === "active" ? "status.active" : p.status === "planning" ? "status.planning" : p.status === "on_hold" ? "status.onHold" : "status.completed"
    ),
    owner: members.get(p.ownerId)?.name ?? "",
    due: fmtDate(p.due, locale),
    progress: fmtPct(projectProgress(data, p), locale),
    approved: fmtPct(projectApprovedPct(data, p), locale),
    health: fmtPct(projectHealth(data, p), locale),
  }));

  const summary = t("reports.summaryText", {
    projects: n(data.projects.length),
    tasks: n(data.tasks.length),
    blockers: n(m.openRisks.length),
    launch: n(avgReady),
  });

  const exportCsv = () => {
    const headers = [
      t("common.name"),
      t("common.status"),
      t("common.owner"),
      t("common.deadline"),
      t("common.progress"),
      t("reports.kpiApproved"),
      t("common.health"),
    ];
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const lines = [headers.map(esc).join(","), ...reportRows.map((r) => Object.values(r).map(esc).join(","))];
    download("portfolio-report.csv", "text/csv;charset=utf-8", "\ufeff" + lines.join("\n"));
    show(t("reports.exported"));
  };

  const reportHtml = (title: string) => {
    const rows = reportRows
      .map(
        (r) =>
          `<tr><td>${r.name}</td><td>${r.status}</td><td>${r.owner}</td><td>${r.due}</td><td>${r.progress}</td><td>${r.approved}</td><td>${r.health}</td></tr>`
      )
      .join("");
    return `<!doctype html><html dir="${dir}" lang="${locale}"><head><meta charset="utf-8"><title>${title}</title>
<style>body{font-family:system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;color:#191c28;padding:32px;font-size:13px}
h1{font-size:22px;margin:0 0 4px}p.meta{color:#6d7488;margin:0 0 20px}
table{border-collapse:collapse;width:100%;margin-top:12px}th,td{border:1px solid #d5d8e6;padding:7px 9px;text-align:${dir === "rtl" ? "right" : "left"}}
th{background:#f3f4f9;font-size:11px;text-transform:uppercase;letter-spacing:.06em}
.summary{border:1px solid #d5d8e6;border-radius:10px;padding:12px 14px;background:#f8f9fc;line-height:1.6}
.note{color:#6d7488;font-size:11px;margin-top:14px}</style></head>
<body><h1>${title}</h1><p class="meta">Northwind · ${t("reports.generatedOn", { date: today })}</p>
<div class="summary">${summary}</div>
<table><thead><tr><th>${t("common.name")}</th><th>${t("common.status")}</th><th>${t("common.owner")}</th><th>${t("common.deadline")}</th><th>${t("common.progress")}</th><th>${t("reports.kpiApproved")}</th><th>${t("common.health")}</th></tr></thead><tbody>${rows}</tbody></table>
<p class="note">${t("reports.summaryNote")}</p></body></html>`;
  };

  const exportWord = () => {
    download("portfolio-report.doc", "application/msword;charset=utf-8", reportHtml(t("reports.documentTitle")));
    show(t("reports.exported"));
  };

  const exportPdf = () => {
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(reportHtml(t("reports.documentTitle")));
    win.document.close();
    win.focus();
    window.setTimeout(() => win.print(), 350);
    show(t("reports.exported"));
  };

  const kpis = [
    { label: t("reports.kpiProjects"), value: data.projects.length, icon: FolderKanban, tone: "brand" as const },
    { label: t("reports.kpiTasks"), value: data.tasks.length, icon: ListChecks, tone: "info" as const },
    { label: t("reports.kpiBlockers"), value: m.openRisks.length, icon: ShieldAlert, tone: "bad" as const },
    { label: t("reports.kpiApproved"), value: m.approved.length, icon: CheckCircle2, tone: "good" as const },
  ];

  return (
    <>
      <PageHeader
        eyebrow={t("reports.eyebrow")}
        title={t("reports.title")}
        subtitle={t("reports.subtitle")}
        actions={
          <>
            <Button variant="secondary" icon={Sparkles} onClick={() => setGenerated(true)}>
              {t("reports.generate")}
            </Button>
            <Button variant="primary" icon={ArrowDownToLine} onClick={exportPdf}>
              {t("action.export")}
            </Button>
          </>
        }
      />
      <PageBody>
        <div className="rise-list mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((k) => (
            <Card key={k.label} className="flex items-center justify-between gap-3 px-5 py-4">
              <div>
                <div className="label">{k.label}</div>
                <div className="mt-1 text-[25px] font-bold leading-8">{n(k.value)}</div>
              </div>
              <span
                className={cx(
                  "inline-flex h-9 w-9 items-center justify-center rounded-[10px]",
                  k.tone === "brand"
                    ? "bg-brand-50 text-brand-600"
                    : k.tone === "info"
                      ? "bg-info-soft text-info"
                      : k.tone === "bad"
                        ? "bg-bad-soft text-bad"
                        : "bg-good-soft text-good"
                )}
              >
                <k.icon size={17} strokeWidth={1.9} aria-hidden />
              </span>
            </Card>
          ))}
        </div>

        <Card className={cx("mb-4 overflow-hidden border-brand-100", generated && "bg-brand-50/40")}>
          <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-start">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Sparkles size={18} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-md font-semibold">{t("reports.summary")}</h2>
                <span className="pill border-brand-100 bg-white/70 text-brand-700">
                  {t("reports.generatedOn", { date: today })}
                </span>
              </div>
              <p className="mt-1.5 max-w-4xl text-sm leading-6 text-ink-soft">{summary}</p>
              <p className="mt-1.5 text-2xs text-faint">{t("reports.summaryNote")}</p>
            </div>
          </div>
        </Card>

        <div className="rise-list grid gap-4 lg:grid-cols-2">
          <Panel title={t("reports.tasksByStatus")} icon={ListChecks}>
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <Donut
                data={taskSlices}
                centerValue={n(data.tasks.length)}
                centerLabel={t("reports.donutTotal")}
                ariaLabel={t("reports.tasksByStatus")}
              />
              <ul className="w-full space-y-2">
                {taskSlices.map((s) => (
                  <li key={s.label} className="flex items-center gap-2 text-sm">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: s.color }} aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-ink-soft">{s.label}</span>
                    <span className="font-semibold">{n(s.value)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>

          <Panel title={t("reports.projectsByStatus")} icon={BarChart3}>
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <Donut
                data={projectSlices}
                centerValue={n(data.projects.length)}
                centerLabel={t("reports.donutTotal")}
                ariaLabel={t("reports.projectsByStatus")}
              />
              <ul className="w-full space-y-2">
                {projectSlices.map((s) => (
                  <li key={s.label} className="flex items-center gap-2 text-sm">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: s.color }} aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-ink-soft">{s.label}</span>
                    <span className="font-semibold">{n(s.value)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>

          <Panel title={t("reports.launchReadiness")} icon={Gauge}>
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <div className="text-[26px] font-bold leading-8">{fmtPct(avgReady, locale)}</div>
                <div className="text-xs text-muted">{t("reports.avgApproved")}</div>
              </div>
              <span className="text-2xs text-faint">
                {t("reports.phaseProgress", { done: n(m.completedPhases), total: n(m.totalPhases) })}
              </span>
            </div>
            <ul className="space-y-3">
              {activeProjects.map((p) => {
                const pct = projectApprovedPct(data, p);
                return (
                  <li key={p.id}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-medium text-ink-soft">{p.name}</span>
                      <span className="shrink-0 text-xs text-muted">{fmtPct(pct, locale)}</span>
                    </div>
                    <Progress value={pct} tone={pct >= 60 ? "good" : pct >= 30 ? "brand" : "warn"} />
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel title={t("reports.blockersByImpact")} icon={ShieldAlert}>
            <BarList items={impactItems} formatValue={n} />
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
              <div className="rounded-[10px] bg-canvas/60 px-3 py-2.5">
                <div className="text-lg font-bold leading-6">{n(m.openRisks.length)}</div>
                <div className="text-2xs text-muted">{t("reports.blockedSub")}</div>
              </div>
              <div className="rounded-[10px] bg-canvas/60 px-3 py-2.5">
                <div className="text-lg font-bold leading-6">{n(m.pending.length)}</div>
                <div className="text-2xs text-muted">{t("reports.awaiting")}</div>
              </div>
            </div>
          </Panel>

          <Panel title={t("reports.teamWorkload")} icon={Users}>
            <BarList items={workloadItems} formatValue={n} />
            <div className="mt-2 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
              <span>{t("reports.avgPerPerson")}</span>
              <span className="font-semibold text-ink-soft">
                {n(m.workload.length ? Math.round(m.openTasks.length / m.workload.length) : 0)}
              </span>
            </div>
          </Panel>

          <Panel title={t("reports.deadlineRisk")} icon={CalendarClock}>
            {m.overdue.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">{t("common.noData")}</p>
            ) : (
              <ul className="space-y-2.5">
                {m.overdue.slice(0, 5).map((task) => {
                  const project = data.projects.find((p) => p.id === task.projectId);
                  return (
                    <li key={task.id} className="flex items-center gap-2 rounded-[10px] border border-line px-3 py-2">
                      <Clock size={13} className="shrink-0 text-bad" aria-hidden />
                      <span className="min-w-0 flex-1 truncate text-sm text-ink-soft">{task.title}</span>
                      <span className="shrink-0 text-2xs font-semibold text-bad">{project?.name}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title={t("reports.exportTitle")} icon={FileText} className="lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-line bg-canvas/40 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{t("reports.exportSub")}</p>
                <p className="mt-0.5 text-xs text-muted">{t("reports.exportNote")}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" icon={FileText} onClick={exportPdf}>
                  {t("reports.pdf")}
                </Button>
                <Button variant="secondary" icon={ArrowDownToLine} onClick={exportWord}>
                  {t("reports.word")}
                </Button>
                <Button variant="secondary" icon={FileSpreadsheet} onClick={exportCsv}>
                  {t("reports.excel")}
                </Button>
              </div>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {[
                { label: t("reports.healthNeeds"), value: m.atRisk.length, tone: "text-bad" },
                {
                  label: t("reports.healthGood"),
                  value: data.projects.filter((p) => projectHealth(data, p) >= 50).length,
                  tone: "text-good",
                },
                { label: t("reports.overdueTasks"), value: m.overdue.length, tone: "text-warn" },
              ].map((item) => (
                <div key={item.label} className="rounded-[10px] border border-line px-3 py-2.5">
                  <div className={cx("text-lg font-bold leading-6", item.tone)}>{n(item.value)}</div>
                  <div className="text-2xs text-muted">{item.label}</div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </PageBody>
      {node}
    </>
  );
}
