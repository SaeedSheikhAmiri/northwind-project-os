import { Link } from "react-router-dom";
import { Check, ClipboardCheck, Clock, FolderKanban, X } from "lucide-react";
import { useI18n } from "../lib/i18n";
import { fmtNumber } from "../lib/dates";
import { useApp } from "../lib/store";
import { fmtDate, relTime } from "../lib/dates";
import { memberMap, phasesOf, projectMap } from "../lib/metrics";
import {
  ApprovalPill,
  PhaseStatusPill,
} from "../components/pills";
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  PageBody,
  PageHeader,
  Panel,
  Progress,
  cx,
} from "../components/ui";

export default function Approvals() {
  const { t, locale } = useI18n();
  const { data, actions } = useApp();
  const members = memberMap(data);
  const projects = projectMap(data);

  const pending = [...data.approvals]
    .filter((a) => a.status === "pending")
    .sort((a, b) => +new Date(a.requestedAt) - +new Date(b.requestedAt));
  const recent = [...data.approvals]
    .filter((a) => a.status !== "pending")
    .sort(
      (a, b) =>
        +new Date(b.decidedAt ?? b.requestedAt) - +new Date(a.decidedAt ?? a.requestedAt)
    )
    .slice(0, 10);

  const decide = (id: string, approve: boolean) => {
    if (window.confirm(t(approve ? "approvals.approveConfirm" : "approvals.rejectConfirm"))) {
      if (approve) actions.approve(id);
      else actions.reject(id);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow={t("nav.workspace")}
        title={t("approvals.title")}
        subtitle={t("approvals.subtitle")}
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-warn/20 bg-warn-soft px-3 py-1.5 text-xs font-semibold text-warn">
            <Clock size={13} aria-hidden />
            {t("approvals.waitingCount", { n: fmtNumber(pending.length, locale) })}
          </span>
        }
      />
      <PageBody>
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel
            title={t("approvals.pending")}
            icon={ClipboardCheck}
            className="lg:col-span-2"
            action={<span className="text-xs font-semibold text-faint">{t("approvals.waitingOnYou")}</span>}
          >
            {pending.length === 0 ? (
              <EmptyState icon={ClipboardCheck} title={t("approvals.none")} hint={t("empty.nothingWaitingHint")} />
            ) : (
              <ul className="space-y-3">
                {pending.map((a) => {
                  const project = projects.get(a.projectId);
                  const phase = data.phases.find((p) => p.id === a.phaseId);
                  const requester = members.get(a.requestedById);
                  const phaseProgress = phase?.progress ?? 0;
                  return (
                    <li key={a.id}>
                      <Card className="px-4 py-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-md font-semibold text-ink">{a.title}</h3>
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                              {project && (
                                <Link
                                  to={`/projects/${project.id}`}
                                  className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                                >
                                  <FolderKanban size={12} aria-hidden />
                                  {project.name}
                                </Link>
                              )}
                              <span>{t("approvals.requested", { name: requester?.name ?? t("common.none") })}</span>
                              <span>{relTime(a.requestedAt, locale)}</span>
                            </div>
                          </div>
                          <ApprovalPill state={a.status} />
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[10px] bg-canvas/60 px-3 py-2.5">
                          {phase ? (
                            <>
                              <span className="inline-flex items-center gap-1.5 text-xs text-ink-soft">
                                <PhaseStatusPill status={phase.status} />
                                {t("phase.progressHint", { pct: fmtNumber(phaseProgress, locale) })}
                              </span>
                              <span className="text-xs text-muted">
                                {t("common.due", { date: fmtDate(phase.due, locale) })}
                              </span>
                              <span className="ms-auto inline-flex items-center gap-2">
                                <Progress value={phaseProgress} className="w-20" />
                              </span>
                            </>
                          ) : (
                            <span className="text-xs text-muted">{t("common.noData")}</span>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-xs text-muted">
                            <Avatar member={requester} size="xs" />
                            {requester?.role}
                          </span>
                          <div className="flex items-center gap-2">
                            <Button variant="ghost" size="sm" icon={X} onClick={() => decide(a.id, false)}>
                              {t("action.reject")}
                            </Button>
                            <Button variant="primary" size="sm" icon={Check} onClick={() => decide(a.id, true)}>
                              {t("action.approve")}
                            </Button>
                          </div>
                        </div>
                      </Card>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title={t("approvals.recent")} icon={Clock}>
            {recent.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">{t("approvals.noRecent")}</p>
            ) : (
              <ul className="divide-line">
                {recent.map((a) => {
                  const project = projects.get(a.projectId);
                  const decider = a.decidedById ? members.get(a.decidedById) : undefined;
                  const approved = a.status === "approved";
                  return (
                    <li key={a.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                      <span
                        className={cx(
                          "mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                          approved ? "bg-good-soft text-good" : "bg-bad-soft text-bad"
                        )}
                        aria-hidden
                      >
                        {approved ? <Check size={14} strokeWidth={2.4} /> : <X size={14} strokeWidth={2.4} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium leading-5 text-ink-soft">{a.title}</p>
                        <p className="mt-0.5 text-xs leading-4 text-muted">{project?.name}</p>
                        {a.decidedAt ? (
                          <p className="text-xs leading-4 text-faint">
                            {t("approvals.decided", { date: fmtDate(a.decidedAt, locale) })}
                          </p>
                        ) : null}
                        {decider && (
                          <p className="mt-1 flex items-center gap-1.5 text-2xs text-faint">
                            <Avatar member={decider} size="xs" />
                            {t("approvals.decidedBy", { name: decider.name })}
                          </p>
                        )}
                      </div>
                      <ApprovalPill state={a.status} />
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { label: t("approvals.waitingCount", { n: fmtNumber(pending.length, locale) }), value: pending.length, icon: Clock, tone: "warn" as const },
            {
              label: t("reports.approvedStatus"),
              value: data.approvals.filter((a) => a.status === "approved").length,
              icon: Check,
              tone: "good" as const,
            },
            {
              label: t("nav.projects"),
              value: new Set(data.approvals.map((a) => a.projectId)).size,
              icon: FolderKanban,
              tone: "brand" as const,
            },
          ].map((item) => (
            <Card key={item.label} className="flex items-center gap-3 px-4 py-3">
              <span
                className={cx(
                  "inline-flex h-9 w-9 items-center justify-center rounded-[10px]",
                  item.tone === "warn"
                    ? "bg-warn-soft text-warn"
                    : item.tone === "good"
                      ? "bg-good-soft text-good"
                      : "bg-brand-50 text-brand-600"
                )}
              >
                <item.icon size={16} strokeWidth={1.9} aria-hidden />
              </span>
              <div>
                <div className="text-lg font-bold leading-6">{fmtNumber(item.value, locale)}</div>
                <div className="text-2xs font-semibold uppercase tracking-[0.06em] text-faint">{item.label}</div>
              </div>
            </Card>
          ))}
        </div>
      </PageBody>
    </>
  );
}
