import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CircleAlert,
  Clock,
  Plus,
  ShieldAlert,
  TriangleAlert,
  Users,
} from "lucide-react";
import { useI18n } from "../lib/i18n";
import { useApp } from "../lib/store";
import { fmtDate, fmtNumber } from "../lib/dates";
import { getMetrics, memberMap, projectMap } from "../lib/metrics";
import type { Priority, RiskStatus } from "../lib/types";
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageBody,
  PageHeader,
  Panel,
  Segmented,
  cx,
} from "../components/ui";
import { ImpactPill, RiskStatusPill, TaskStatusPill } from "../components/pills";

type Filter = "all" | RiskStatus;

export default function Risks() {
  const { t, locale } = useI18n();
  const { data, actions } = useApp();
  const members = memberMap(data);
  const projects = projectMap(data);
  const m = getMetrics(data);

  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState(data.projects[0]?.id ?? "");
  const [impact, setImpact] = useState<Priority>("high");
  const [ownerId, setOwnerId] = useState(data.currentUserId);

  const risks = useMemo(
    () => data.risks.filter((r) => filter === "all" || r.status === filter),
    [data.risks, filter]
  );

  const submit = () => {
    if (!title.trim() || !projectId) return;
    actions.addRisk({ title: title.trim(), projectId, impact, ownerId });
    setTitle("");
    setImpact("high");
    setOpen(false);
  };

  const stats = [
    { label: t("risks.blockers"), value: m.openRisks.length, icon: ShieldAlert, tone: "bad" as const },
    { label: t("risks.highImpact"), value: m.blockersByImpact.high, icon: TriangleAlert, tone: "warn" as const },
    { label: t("risks.overdue"), value: m.overdue.length, icon: Clock, tone: "warn" as const },
    {
      label: t("risk.investigating"),
      value: data.risks.filter((r) => r.status === "investigating").length,
      icon: CircleAlert,
      tone: "info" as const,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={t("nav.workspace")}
        title={t("risks.title")}
        subtitle={t("risks.subtitle")}
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setOpen(true)}>
            {t("risks.add")}
          </Button>
        }
      />
      <PageBody>
        <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((s) => (
            <Card key={s.label} className="flex items-center gap-3 px-4 py-3.5">
              <span
                className={cx(
                  "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]",
                  s.tone === "bad"
                    ? "bg-bad-soft text-bad"
                    : s.tone === "warn"
                      ? "bg-warn-soft text-warn"
                      : "bg-info-soft text-info"
                )}
              >
                <s.icon size={17} strokeWidth={1.9} aria-hidden />
              </span>
              <div className="min-w-0">
                <div className="text-xl font-bold leading-6">{fmtNumber(s.value, locale)}</div>
                <div className="truncate text-xs text-muted">{s.label}</div>
              </div>
            </Card>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="overflow-hidden lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
              <h2 className="flex items-center gap-2 text-md font-semibold">
                <ShieldAlert size={16} className="text-muted" aria-hidden />
                {t("risks.register")}
              </h2>
              <Segmented<Filter>
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "all", label: t("action.all") },
                  { value: "open", label: t("risk.open") },
                  { value: "investigating", label: t("risk.investigating") },
                  { value: "mitigated", label: t("risk.mitigated") },
                ]}
              />
            </div>

            {risks.length === 0 ? (
              <EmptyState
                compact
                icon={ShieldAlert}
                title={filter === "all" ? t("risks.empty") : t("risks.noMatch")}
                className="m-4"
              />
            ) : (
              <>
                <div className="hidden grid-cols-[minmax(0,2.6fr)_100px_84px_120px_110px] gap-3 border-b border-line bg-canvas/60 px-5 py-2 md:grid">
                  {[
                    t("risks.colRisk"),
                    t("common.project"),
                    t("common.impact"),
                    t("common.owner"),
                    t("common.status"),
                  ].map((label) => (
                    <span key={label} className="label">
                      {label}
                    </span>
                  ))}
                </div>
                <ul className="divide-line">
                  {risks.map((r) => {
                    const owner = members.get(r.ownerId);
                    const project = projects.get(r.projectId);
                    return (
                      <li
                        key={r.id}
                        className="grid grid-cols-2 items-center gap-x-3 gap-y-2 px-5 py-3 md:grid-cols-[minmax(0,2.6fr)_100px_84px_120px_110px]"
                      >
                        <div className="col-span-2 flex min-w-0 items-start gap-2.5 md:col-span-1">
                          <CircleAlert
                            size={15}
                            className={cx(
                              "mt-0.5 shrink-0",
                              r.impact === "high" ? "text-bad" : r.impact === "medium" ? "text-warn" : "text-faint"
                            )}
                            aria-hidden
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium leading-5 text-ink">{r.title}</p>
                            <p className="mt-0.5 text-2xs text-faint">
                              {t("risks.colRaised")} {fmtDate(r.createdAt, locale)}
                            </p>
                          </div>
                        </div>
                        <div className="min-w-0">
                          {project ? (
                            <Link
                              to={`/projects/${project.id}`}
                              className="block truncate text-xs font-medium text-brand-700 hover:underline"
                            >
                              {project.name}
                            </Link>
                          ) : (
                            <span className="text-xs text-faint">{t("common.noProject")}</span>
                          )}
                        </div>
                        <div>
                          <ImpactPill impact={r.impact} />
                        </div>
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Avatar member={owner} size="xs" />
                          <span className="truncate text-xs text-ink-soft">{owner?.name}</span>
                        </div>
                        <div className="col-span-2 md:col-span-1">
                          <RiskStatusPill status={r.status} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </Card>

          <div className="space-y-4">
            <Panel title={t("risks.overdue")} icon={Clock} action={<span className="text-xs font-semibold text-faint">{fmtNumber(m.overdue.length, locale)}</span>}>
              {m.overdue.length === 0 ? (
                <p className="py-4 text-sm text-muted">{t("common.noData")}</p>
              ) : (
                <ul className="space-y-2.5">
                  {m.overdue.slice(0, 6).map((task) => {
                    const project = projects.get(task.projectId);
                    const assignee = members.get(task.assigneeId);
                    return (
                      <li key={task.id} className="rounded-[10px] border border-line bg-canvas/40 px-3 py-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium leading-5 text-ink-soft">{task.title}</p>
                          <span className="shrink-0 text-2xs font-semibold text-bad">{fmtDate(task.due, locale)}</span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          <TaskStatusPill status={task.status} />
                          <span className="truncate text-2xs text-faint">{project?.name}</span>
                          {assignee && <Avatar member={assignee} size="xs" className="ms-auto" />}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            <Panel title={t("exec.teamCapacity")} icon={Users}>
              <ul className="space-y-3">
                {m.workload.slice(0, 5).map((w) => (
                  <li key={w.member.id} className="flex items-center gap-2.5">
                    <Avatar member={w.member} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-sm text-ink-soft">{w.member.name}</span>
                    <span className="rounded-full bg-canvas-deep px-2 py-0.5 text-2xs font-semibold text-muted">
                      {fmtNumber(w.open, locale)}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      </PageBody>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t("risks.newTitle")}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>{t("action.cancel")}</Button>
            <Button variant="primary" icon={Plus} onClick={submit} disabled={!title.trim() || !projectId}>
              {t("risks.create")}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label={t("risks.titleField")} htmlFor="risk-title">
            <input
              id="risk-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("risks.titleField")}
              className="input"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("risks.projectField")} htmlFor="risk-project">
              <select
                id="risk-project"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="select"
              >
                {data.projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </Field>
            <Field label={t("risks.ownerField")} htmlFor="risk-owner">
              <select
                id="risk-owner"
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
                className="select"
              >
                {data.members.map((mm) => (
                  <option key={mm.id} value={mm.id}>{mm.name}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label={t("risks.impactField")}>
            <Segmented<Priority>
              value={impact}
              onChange={setImpact}
              options={[
                { value: "high", label: t("priority.high") },
                { value: "medium", label: t("priority.medium") },
                { value: "low", label: t("priority.low") },
              ]}
            />
          </Field>
        </div>
      </Modal>
    </>
  );
}
