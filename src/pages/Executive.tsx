import { Link } from "react-router-dom";
import {
  Activity as ActivityIcon,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
  Compass,
  FolderPlus,
  HeartPulse,
  LayoutGrid,
  MessagesSquare,
  Rocket,
  ShieldAlert,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useI18n, type TKey } from "../lib/i18n";
import { useApp } from "../lib/store";
import { fmtDate, fmtNumber, fmtPct, relTime } from "../lib/dates";
import {
  getMetrics,
  memberMap,
  phasesOf,
  projectApprovedPct,
  projectHealth,
  topRisk,
} from "../lib/metrics";
import type { ActivityAction } from "../lib/types";
import {
  Badge,
  Button,
  Card,
  IconButton,
  PageBody,
  PageHeader,
  Panel,
  Progress,
  cx,
} from "../components/ui";
import { PhaseStatusPill, PriorityPill, ProjectStatusPill } from "../components/pills";

const ACT_ICON: Record<ActivityAction, LucideIcon> = {
  created_board: LayoutGrid,
  updated_board: LayoutGrid,
  approved: Check,
  created_project: FolderPlus,
  completed_task: CheckCircle2,
  message: MessagesSquare,
  created_risk: ShieldAlert,
};

const BRIEF_TONE = {
  warn: "bg-warn-soft text-warn",
  info: "bg-info-soft text-info",
  violet: "bg-violet-soft text-violet",
  bad: "bg-bad-soft text-bad",
  good: "bg-good-soft text-good",
  brand: "bg-brand-50 text-brand-600",
} as const;

export default function Executive() {
  const { t, locale } = useI18n();
  const { data, actions } = useApp();
  const m = getMetrics(data);
  const members = memberMap(data);
  const me = data.members.find((x) => x.id === data.currentUserId);
  const firstName = me?.name.split(" ")[0] ?? "";
  const n = (v: number) => fmtNumber(v, locale);
  const focus = m.focus;
  const focusHealth = focus ? projectHealth(data, focus) : 0;
  const focusRisk = focus ? topRisk(data, focus.id) : undefined;
  const activeProjects = data.projects.filter((p) => p.status !== "completed").slice(0, 5);
  const strategic = data.projects
    .filter((p) => p.status !== "completed" && (p.priority === "high" || m.atRisk.some((r) => r.id === p.id)))
    .slice(0, 3);

  const brief: {
    icon: LucideIcon;
    label: string;
    value: number;
    sub: string;
    tone: keyof typeof BRIEF_TONE;
    to?: string;
  }[] = [
    {
      icon: HeartPulse,
      label: t("exec.health"),
      value: m.needsAttention,
      sub: t("exec.healthSub", { n: n(m.needsAttention) }),
      tone: "warn",
    },
    {
      icon: Rocket,
      label: t("exec.launch"),
      value: m.launchSoon,
      sub: t("exec.launchSub", { n: n(m.launchSoon), pct: n(m.focusApproved) }),
      tone: "info",
    },
    {
      icon: ClipboardCheck,
      label: t("exec.decisions"),
      value: m.pending.length,
      sub:
        m.pending.length > 0
          ? t("exec.decisionsSub", { n: n(m.pending.length) })
          : t("exec.decisionsClear"),
      tone: "violet",
      to: "/approvals",
    },
    {
      icon: ShieldAlert,
      label: t("exec.risks"),
      value: m.openRisks.length,
      sub: t("exec.risksSub", { n: n(m.openRisks.length) }),
      tone: "bad",
      to: "/risks",
    },
    {
      icon: Compass,
      label: t("exec.strategy"),
      value: m.atRisk.length,
      sub: t("exec.strategySub", { n: n(m.atRisk.length) }),
      tone: "warn",
    },
    {
      icon: Users,
      label: t("exec.capacity"),
      value: m.openTasks.length,
      sub: t("exec.capacitySub", { open: n(m.openTasks.length), people: n(m.contributors) }),
      tone: "good",
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={t("exec.eyebrow")}
        title={t("exec.welcome", { name: firstName })}
        subtitle={t("exec.subtitle")}
      />
      <PageBody className="space-y-4">
        <Card className="p-5 animate-fade-up">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-md font-bold">{t("exec.briefTitle")}</h2>
              <p className="mt-0.5 text-sm text-muted">{t("exec.briefSubtitle")}</p>
            </div>
            <Link
              to="/risks"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 transition-colors hover:bg-brand-100"
            >
              <ArrowRight size={13} className="dir-flip" aria-hidden />
              {t("exec.nextBlocker", { n: n(m.openRisks.length) })}
            </Link>
          </div>
          <div className="rise-list mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {brief.map((b) => {
              const inner = (
                <>
                  <div className="flex items-start justify-between gap-1">
                    <span className="label block min-w-0 break-words pe-1 leading-[1.35]" title={b.label}>
                      {b.label}
                    </span>
                    <span
                      className={cx(
                        "grid h-6 w-6 shrink-0 place-items-center rounded-[7px]",
                        BRIEF_TONE[b.tone]
                      )}
                    >
                      <b.icon size={13} strokeWidth={2} aria-hidden />
                    </span>
                  </div>
                  <div className="mt-2 text-[24px] font-bold leading-7 tracking-[-0.02em]">
                    {n(b.value)}
                  </div>
                  <div className="mt-0.5 line-clamp-2 text-xs leading-4 text-muted">{b.sub}</div>
                </>
              );
              return b.to ? (
                <Link
                  key={b.label}
                  to={b.to}
                  className="rounded-xl border border-line bg-surface p-3.5 transition-colors hover:border-brand-200 hover:bg-brand-50/30"
                >
                  {inner}
                </Link>
              ) : (
                <div key={b.label} className="rounded-xl border border-line bg-surface p-3.5">
                  {inner}
                </div>
              );
            })}
          </div>
        </Card>

        <div className="rise-list grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Kpi label={t("exec.kpiActive")} value={n(m.projectCounts.active)} icon={Building2} tone="brand" />
          <Kpi label={t("exec.kpiAtRisk")} value={n(m.atRisk.length)} icon={ShieldAlert} tone="warn" />
          <Kpi label={t("exec.kpiPending")} value={n(m.pending.length)} icon={ClipboardCheck} tone="violet" />
          <Kpi label={t("exec.kpiCompleted")} value={n(m.projectCounts.completed)} icon={CheckCircle2} tone="good" />
        </div>

        <div className="grid items-start gap-4 xl:grid-cols-12">
          <Panel
            className="xl:col-span-8"
            title={t("exec.portfolio")}
            icon={Compass}
            action={
              <Link to="/projects" className="text-sm font-semibold text-brand-700 hover:underline">
                {t("exec.allProjects")}
              </Link>
            }
            bodyClassName="px-0 pb-0"
          >
            <div className="divide-y divide-line border-t border-line">
              {activeProjects.map((p) => {
                const health = projectHealth(data, p);
                const risk = topRisk(data, p.id);
                const approved = projectApprovedPct(data, p);
                const projectPhases = phasesOf(data, p.id);
                const blockers = data.risks.filter(
                  (r) => r.projectId === p.id && r.status !== "mitigated"
                ).length;
                const overdue = data.tasks.filter(
                  (task) =>
                    task.projectId === p.id &&
                    task.status !== "completed" &&
                    +new Date(task.due) < Date.now()
                ).length;
                return (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 row-hover"
                  >
                    <div className="min-w-[190px] flex-1">
                      <Link
                        to={`/projects/${p.id}`}
                        className="text-md font-semibold transition-colors hover:text-brand-700"
                      >
                        {p.name}
                      </Link>
                      <p className="mt-0.5 line-clamp-1 text-xs text-muted">{p.description}</p>
                      <p className="mt-1 text-xs text-faint">
                        {t("common.due", { date: fmtDate(p.due, locale) })} ·{" "}
                        {members.get(p.ownerId)?.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ProjectStatusPill status={p.status} />
                      <PriorityPill priority={p.priority} />
                    </div>
                    <div className="w-[136px] shrink-0">
                      {risk ? (
                        <Badge
                          tone={
                            risk.impact === "high" ? "bad" : risk.impact === "medium" ? "warn" : "info"
                          }
                        >
                          {risk.impact === "high"
                            ? t("exec.riskHigh")
                            : risk.impact === "medium"
                              ? t("exec.riskMedium")
                              : t("exec.riskLow")}
                        </Badge>
                      ) : (
                        <Badge tone="good">–</Badge>
                      )}
                      <div className="mt-1 text-xs text-muted">
                        {t("exec.blockersOverdue", { b: n(blockers), o: n(overdue) })}
                      </div>
                    </div>
                    <div className="w-[150px] shrink-0">
                      <div className="flex items-center justify-between text-2xs font-semibold uppercase tracking-[0.06em] text-faint">
                        <span>{t("exec.healthLabel")}</span>
                        <span className="text-ink-soft">{n(health)}</span>
                      </div>
                      <Progress
                        value={health}
                        tone={health >= 70 ? "good" : health >= 50 ? "warn" : "bad"}
                        className="mt-1.5"
                      />
                      <div className="mt-1 text-2xs text-faint">
                        {t("exec.approvedPhases", { pct: n(approved) })}
                      </div>
                    </div>
                    <Link
                      to={`/projects/${p.id}`}
                      aria-label={p.name}
                      className="icon-btn shrink-0"
                    >
                      <ArrowUpRight size={15} aria-hidden />
                    </Link>
                    {projectPhases.length > 0 && (
                      <span className="sr-only">{projectPhases.length}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel
            className="xl:col-span-4"
            title={t("exec.decisionQueue")}
            icon={ClipboardCheck}
            action={
              <Link to="/approvals" className="text-sm font-semibold text-brand-700 hover:underline">
                {t("exec.allProjects")}
              </Link>
            }
            bodyClassName="px-0 pb-0"
          >
            {m.pending.length === 0 ? (
              <div className="border-t border-line px-5 py-10 text-center text-sm text-muted">
                {t("empty.nothingWaiting")}
              </div>
            ) : (
              <div className="divide-y divide-line border-t border-line">
                {m.pending.slice(0, 4).map((a) => {
                  const project = data.projects.find((p) => p.id === a.projectId);
                  return (
                    <div key={a.id} className="flex items-start gap-2 px-5 py-3.5">
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/projects/${a.projectId}`}
                          className="block truncate text-base font-semibold hover:text-brand-700"
                        >
                          {a.title}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {project?.name} · {members.get(a.requestedById)?.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <IconButton
                          icon={Check}
                          label={t("action.approve")}
                          className="h-7 w-7 text-good hover:bg-good-soft hover:text-good"
                          onClick={() => actions.approve(a.id)}
                        />
                        <IconButton
                          icon={X}
                          label={t("action.reject")}
                          className="h-7 w-7 text-bad hover:bg-bad-soft hover:text-bad"
                          onClick={() => actions.reject(a.id)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>

          <Panel
            className="xl:col-span-8"
            title={t("exec.riskOverview")}
            icon={ShieldAlert}
            action={
              <Link to="/risks" className="text-sm font-semibold text-brand-700 hover:underline">
                {t("exec.fullRegister")}
              </Link>
            }
            bodyClassName="px-0 pb-0"
          >
            {m.openRisks.length === 0 ? (
              <div className="border-t border-line px-5 py-10 text-center text-sm text-muted">
                {t("risks.empty")}
              </div>
            ) : (
              <div className="divide-y divide-line border-t border-line">
                {m.openRisks.slice(0, 3).map((r) => {
                  const project = data.projects.find((p) => p.id === r.projectId);
                  return (
                    <div key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                      <CircleAlert size={16} className="shrink-0 text-bad" aria-hidden />
                      <div className="min-w-[180px] flex-1">
                        <div className="text-base font-medium text-ink">{r.title}</div>
                        <div className="mt-0.5 text-xs text-muted">{project?.name}</div>
                      </div>
                      <Badge tone={r.impact === "high" ? "bad" : r.impact === "medium" ? "warn" : "info"}>
                        {t("common.impact")}: {t(`priority.${r.impact}` as TKey)}
                      </Badge>
                      <Badge tone={r.status === "investigating" ? "warn" : "muted"}>
                        {t(`risk.${r.status}` as TKey)}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>

          <Panel className="xl:col-span-4" title={t("exec.launchReadiness")} icon={Rocket}>
            {focus ? (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/projects/${focus.id}`}
                    className="text-md font-semibold hover:text-brand-700"
                  >
                    {focus.name}
                  </Link>
                  <span className="text-md font-bold">{fmtPct(m.focusApproved, locale)}</span>
                </div>
                <div className="text-xs text-muted">
                  {t("exec.launchDate", { date: fmtDate(focus.due, locale) })}
                </div>
                <Progress value={m.focusApproved} tone="brand" />
                <div className="flex items-center justify-between text-xs text-faint">
                  <span>{t("exec.approvedPhases", { pct: n(m.focusApproved) })}</span>
                  <span>{n(m.focusPhases.length)} {t("common.phases")}</span>
                </div>
                {focusRisk && (
                  <div className="mt-1 flex items-center gap-2 rounded-lg border border-[#f4d4da] bg-bad-soft/60 px-3 py-2 text-xs text-bad">
                    <CircleAlert size={14} aria-hidden />
                    <span className="line-clamp-1">{focusRisk.title}</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted">{t("common.noData")}</p>
            )}
          </Panel>

          <Panel className="xl:col-span-7" title={t("exec.strategic")} icon={Compass}>
            {strategic.length === 0 ? (
              <p className="text-sm text-muted">{t("common.noData")}</p>
            ) : (
              <div className="space-y-3">
                {strategic.map((p) => {
                  const pPhases = phasesOf(data, p.id);
                  const current =
                    pPhases.find((ph) => ph.status === "in_progress") ??
                    pPhases.find((ph) => ph.status === "locked") ??
                    pPhases[0];
                  return (
                    <Link
                      key={p.id}
                      to={`/projects/${p.id}`}
                      className="block rounded-xl border border-line bg-canvas/30 p-4 transition-colors hover:border-brand-200 hover:bg-brand-50/30"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-md font-semibold">{p.name}</span>
                        <PriorityPill priority={p.priority} />
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-muted">{p.description}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-faint">
                        <span>{t("exec.now")}:</span>
                        <span className="font-medium text-ink-soft">{current?.name ?? "–"}</span>
                        {current && <PhaseStatusPill status={current.status} />}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </Panel>

          <Panel
            className="xl:col-span-5"
            title={t("exec.teamCapacity")}
            icon={Users}
            bodyClassName="px-0 pb-0"
          >
            <div className="divide-y divide-line border-t border-line">
              {m.workload.slice(0, 6).map(({ member, open }) => (
                <div key={member.id} className="flex items-center gap-3 px-5 py-3">
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold"
                    style={{ backgroundColor: `${member.color}1f`, color: member.color }}
                  >
                    {member.name
                      .split(" ")
                      .map((x) => x[0])
                      .slice(0, 2)
                      .join("")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-base font-medium">{member.name}</div>
                    <div className="truncate text-xs text-muted">{member.role}</div>
                  </div>
                  <Badge tone={open > 2 ? "info" : "muted"}>
                    {n(open)} {t("profile.openTasks")}
                  </Badge>
                </div>
              ))}
            </div>
          </Panel>

          <Panel
            className="xl:col-span-7"
            title={t("exec.feed")}
            icon={ActivityIcon}
            bodyClassName="px-5 pb-5"
          >
            <div className="space-y-3.5">
              {data.activity.slice(0, 5).map((a) => {
                const Icon = ACT_ICON[a.action] ?? ActivityIcon;
                const actor = members.get(a.actorId);
                return (
                  <div key={a.id} className="flex items-start gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-600">
                      <Icon size={14} strokeWidth={1.9} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">
                        <span className="font-semibold">{actor?.name.split(" ")[0] ?? t("activity.someone")}</span>{" "}
                        <span className="text-muted">
                          {t(`activity.${a.action}` as TKey)}
                        </span>
                      </p>
                      <p className="truncate text-xs text-faint">{a.target}</p>
                    </div>
                    <span className="shrink-0 text-xs text-faint">{relTime(a.at, locale)}</span>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel
            className="xl:col-span-5"
            title={t("exec.blocked")}
            icon={ShieldAlert}
            bodyClassName="px-0 pb-0"
          >
            {m.atRisk.length === 0 ? (
              <div className="border-t border-line px-5 py-10 text-center text-sm text-muted">
                {t("risks.empty")}
              </div>
            ) : (
              <div className="divide-y divide-line border-t border-line">
                {m.atRisk.slice(0, 4).map((p) => {
                  const blockers = data.risks.filter(
                    (r) => r.projectId === p.id && r.status !== "mitigated"
                  ).length;
                  return (
                    <div key={p.id} className="flex items-center gap-3 px-5 py-3.5">
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/projects/${p.id}`}
                          className="block truncate text-base font-medium hover:text-brand-700"
                        >
                          {p.name}
                        </Link>
                        <div className="mt-0.5 text-xs text-muted">
                          {t("exec.activeBlockers", { n: n(blockers) })}
                        </div>
                      </div>
                      <Link
                        to={`/projects/${p.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                      >
                        {t("exec.view")}
                        <ArrowRight size={12} className="dir-flip" aria-hidden />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>
        </div>

        <p className="pt-1 text-center text-xs text-faint">
          <Sparkles size={11} className="me-1 inline" aria-hidden />
          {t("reports.summaryNote")}
        </p>
      </PageBody>
    </>
  );
}

function Kpi({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  tone: keyof typeof BRIEF_TONE;
}) {
  return (
    <Card className="flex items-center justify-between gap-2 px-4 py-3.5">
      <div className="min-w-0">
        <div className="label truncate" title={label}>
          {label}
        </div>
        <div className="mt-1 text-[24px] font-bold leading-7">{value}</div>
      </div>
      <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-[9px]", BRIEF_TONE[tone])}>
        <Icon size={15} strokeWidth={1.9} aria-hidden />
      </span>
    </Card>
  );
}
