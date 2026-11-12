import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CircleAlert,
  ClipboardCheck,
  FileText,
  FolderKanban,
  HeartPulse,
  ListChecks,
  Lock,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { useI18n } from "../lib/i18n";
import { useApp } from "../lib/store";
import {
  addDays,
  fmtDate,
  fmtNumber,
  fromDateInput,
  isOverdue,
  relTime,
  toDateInput,
} from "../lib/dates";
import {
  activeRisksOf,
  memberMap,
  phasesOf,
  projectApprovedPct,
  projectHealth,
  projectProgress,
  tasksOf,
} from "../lib/metrics";
import type { Approval, Phase } from "../lib/types";
import {
  Avatar,
  AvatarGroup,
  Button,
  Card,
  Divider,
  EmptyState,
  Field,
  IconButton,
  Modal,
  PageBody,
  PageHeader,
  Panel,
  Progress,
  cx,
} from "../components/ui";
import {
  ApprovalPill,
  ImpactPill,
  PhaseStatusPill,
  PriorityPill,
  ProjectStatusPill,
} from "../components/pills";

export default function ProjectDetail() {
  const { id } = useParams();
  const { t, locale } = useI18n();
  const { data, actions } = useApp();
  const navigate = useNavigate();
  const members = memberMap(data);

  const project = data.projects.find((p) => p.id === id);
  const [phaseOpen, setPhaseOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [files, setFiles] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const [phaseName, setPhaseName] = useState("");
  const [phaseDesc, setPhaseDesc] = useState("");
  const [phaseOwner, setPhaseOwner] = useState(data.currentUserId);
  const [phaseDue, setPhaseDue] = useState(toDateInput(addDays(21)));

  if (!project) {
    return (
      <>
        <PageHeader title={t("common.notFound")} subtitle={t("project.notFound")} />
        <PageBody>
          <EmptyState
            icon={FolderKanban}
            title={t("common.notFound")}
            action={
              <Link to="/projects">
                <Button variant="secondary" icon={ArrowLeft}>
                  {t("project.back")}
                </Button>
              </Link>
            }
          />
        </PageBody>
      </>
    );
  }

  const phases = phasesOf(data, project.id);
  const risks = activeRisksOf(data, project.id);
  const tasks = tasksOf(data, project.id);
  const openTasks = tasks.filter((x) => x.status !== "completed");
  const owner = members.get(project.ownerId);
  const team = project.memberIds
    .map((mid) => members.get(mid))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));
  const health = projectHealth(data, project);
  const progress = projectProgress(data, project);
  const approved = projectApprovedPct(data, project);
  const pendingFor = (phaseId: string): Approval | undefined =>
    data.approvals.find((a) => a.phaseId === phaseId && a.status === "pending");
  const healthTone = health >= 70 ? "good" : health >= 50 ? "warn" : "bad";

  const resetPhase = () => {
    setPhaseName("");
    setPhaseDesc("");
    setPhaseOwner(data.currentUserId);
    setPhaseDue(toDateInput(addDays(21)));
  };

  const addPhase = () => {
    if (!phaseName.trim()) return;
    actions.addPhase(project.id, {
      name: phaseName.trim(),
      description: phaseDesc.trim(),
      ownerId: phaseOwner,
      due: fromDateInput(phaseDue),
    });
    resetPhase();
    setPhaseOpen(false);
  };

  const confirmApprove = (ap: Approval) => {
    if (window.confirm(t("approvals.approveConfirm"))) actions.approve(ap.id);
  };
  const confirmReject = (ap: Approval) => {
    if (window.confirm(t("approvals.rejectConfirm"))) actions.reject(ap.id);
  };

  return (
    <>
      <PageHeader
        eyebrow={t("nav.projects")}
        back={
          <Link
            to="/projects"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-ink"
          >
            <ArrowLeft size={13} className="dir-flip" aria-hidden />
            {t("project.back")}
          </Link>
        }
        title={<span className="flex flex-wrap items-center gap-2.5">{project.name}<ProjectStatusPill status={project.status} /></span>}
        subtitle={project.description}
        actions={
          <>
            <IconButton
              icon={Trash2}
              label={t("project.deleteTitle")}
              onClick={() => setDeleteOpen(true)}
              className="text-faint hover:text-bad"
            />
            <Button variant="primary" icon={Plus} onClick={() => setPhaseOpen(true)}>
              {t("project.addPhase")}
            </Button>
          </>
        }
      />
      <PageBody>
        <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <span className="label">{t("common.health")}</span>
              <HeartPulse size={15} className="text-faint" aria-hidden />
            </div>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-[24px] font-bold leading-7">{fmtNumber(health, locale)}</span>
              <span className="text-sm text-muted">%</span>
            </div>
            <Progress value={health} tone={healthTone} className="mt-2" />
          </Card>
          <Card className="px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <span className="label">{t("common.progress")}</span>
              <ListChecks size={15} className="text-faint" aria-hidden />
            </div>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-[24px] font-bold leading-7">{fmtNumber(progress, locale)}</span>
              <span className="text-sm text-muted">%</span>
            </div>
            <Progress value={progress} className="mt-2" />
            <div className="mt-1.5 text-xs text-muted">
              {t("exec.approvedPhases", { pct: fmtNumber(approved, locale) })}
            </div>
          </Card>
          <Card className="px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <span className="label">{t("common.deadline")}</span>
              <CalendarDays size={15} className="text-faint" aria-hidden />
            </div>
            <div className="mt-1 truncate text-lg font-bold leading-7">{fmtDate(project.due, locale)}</div>
            <div className={cx("mt-1 text-xs", isOverdue(project.due) && project.status !== "completed" ? "font-semibold text-bad" : "text-muted")}>
              {project.status === "completed"
                ? t("status.completed")
                : isOverdue(project.due)
                  ? t("common.overdue")
                  : relTime(project.due, locale)}
            </div>
          </Card>
          <Card className="px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <span className="label">{t("common.tasks")}</span>
              <ClipboardCheck size={15} className="text-faint" aria-hidden />
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-[24px] font-bold leading-7">{fmtNumber(openTasks.length, locale)}</span>
              <span className="text-xs text-muted">/ {fmtNumber(tasks.length, locale)}</span>
            </div>
            <div className="mt-2 flex items-center gap-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1">
                <ShieldAlert size={12} className="text-bad" aria-hidden />
                {t("exec.activeBlockers", { n: fmtNumber(risks.length, locale) })}
              </span>
              <span className="inline-flex items-center gap-1">
                <Users size={12} aria-hidden />
                {fmtNumber(team.length, locale)}
              </span>
            </div>
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <Panel
            title={t("project.phaseTimeline")}
            icon={ListChecks}
            className="lg:col-span-2"
            action={
              <Button variant="ghost" size="sm" icon={Plus} onClick={() => setPhaseOpen(true)}>
                {t("action.addPhase")}
              </Button>
            }
          >
            {phases.length === 0 ? (
              <EmptyState
                compact
                icon={ListChecks}
                title={t("common.noData")}
                action={
                  <Button variant="secondary" size="sm" icon={Plus} onClick={() => setPhaseOpen(true)}>
                    {t("action.addPhase")}
                  </Button>
                }
              />
            ) : (
              <ol className="relative mt-1">
                {phases.map((phase, i) => (
                  <PhaseRow
                    key={phase.id}
                    phase={phase}
                    index={i}
                    last={i === phases.length - 1}
                    owner={members.get(phase.ownerId)}
                    collaborators={phase.collaboratorIds
                      .map((mid) => members.get(mid))
                      .filter((m): m is NonNullable<typeof m> => Boolean(m))}
                    approval={pendingFor(phase.id)}
                    onApprove={confirmApprove}
                    onReject={confirmReject}
                  />
                ))}
              </ol>
            )}
          </Panel>

          <div className="space-y-4">
            <Panel title={t("project.details")} icon={FolderKanban}>
              <dl className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-muted">{t("common.owner")}</dt>
                  <dd className="flex min-w-0 items-center gap-2">
                    <Avatar member={owner} size="sm" />
                    <span className="truncate text-sm font-medium">{owner?.name ?? t("common.none")}</span>
                  </dd>
                </div>
                <Divider />
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-muted">{t("common.priority")}</dt>
                  <dd><PriorityPill priority={project.priority} /></dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-muted">{t("common.start")}</dt>
                  <dd className="text-sm text-ink-soft">{fmtDate(project.start, locale)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-muted">{t("common.deadline")}</dt>
                  <dd className="text-sm text-ink-soft">{fmtDate(project.due, locale)}</dd>
                </div>
                <Divider />
                <div>
                  <dt className="mb-2 text-xs text-muted">{t("common.team")}</dt>
                  <dd className="space-y-2">
                    {team.map((m) => (
                      <div key={m.id} className="flex items-center gap-2">
                        <Avatar member={m} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{m.name}</span>
                          <span className="block truncate text-2xs text-faint">{m.role}</span>
                        </span>
                      </div>
                    ))}
                  </dd>
                </div>
              </dl>
            </Panel>

            <Panel
              title={t("project.activeRisks")}
              icon={ShieldAlert}
              action={<Link to="/risks" className="text-xs font-semibold text-brand-700 hover:underline">{t("action.viewAll")}</Link>}
            >
              {risks.length === 0 ? (
                <p className="text-sm text-muted">{t("risks.empty")}</p>
              ) : (
                <ul className="space-y-2.5">
                  {risks.map((r) => (
                    <li key={r.id} className="rounded-[10px] border border-line bg-canvas/40 px-3 py-2.5">
                      <div className="flex items-start gap-2">
                        <CircleAlert size={14} className="mt-0.5 shrink-0 text-bad" aria-hidden />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium leading-5 text-ink-soft">{r.title}</p>
                          <div className="mt-1.5 flex items-center gap-2">
                            <ImpactPill impact={r.impact} />
                            <span className="text-2xs text-faint">{members.get(r.ownerId)?.name}</span>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel
              title={t("project.documents")}
              icon={FileText}
              action={
                <Button variant="ghost" size="sm" icon={Upload} onClick={() => fileRef.current?.click()}>
                  {t("project.upload")}
                </Button>
              }
            >
              <input
                ref={fileRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  const names = Array.from(e.target.files ?? []).map((f) => f.name);
                  if (names.length) setFiles((prev) => [...names, ...prev]);
                  e.target.value = "";
                }}
              />
              <p className="mb-3 text-xs text-muted">{t("project.documentsDesc")}</p>
              {files.length === 0 ? (
                <p className="rounded-[10px] border border-dashed border-line-strong px-3 py-4 text-center text-xs text-faint">
                  {t("project.noAttachments")}
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {files.map((file, i) => (
                    <li key={`${file}-${i}`} className="flex items-center gap-2 rounded-lg border border-line px-2.5 py-2">
                      <FileText size={13} className="shrink-0 text-muted" aria-hidden />
                      <span className="min-w-0 flex-1 truncate text-xs text-ink-soft">{file}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 text-2xs text-faint">{t("project.uploadHint")}</p>
            </Panel>
          </div>
        </div>
      </PageBody>

      <Modal
        open={phaseOpen}
        onClose={() => setPhaseOpen(false)}
        title={t("phase.newTitle")}
        description={t("phase.lockedHint")}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPhaseOpen(false)}>{t("action.cancel")}</Button>
            <Button variant="primary" icon={Plus} onClick={addPhase} disabled={!phaseName.trim()}>
              {t("action.add")}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label={t("common.name")} htmlFor="ph-name">
            <input id="ph-name" value={phaseName} onChange={(e) => setPhaseName(e.target.value)} placeholder={t("phase.namePh")} className="input" />
          </Field>
          <Field label={t("common.description")} htmlFor="ph-desc">
            <textarea id="ph-desc" value={phaseDesc} onChange={(e) => setPhaseDesc(e.target.value)} placeholder={t("phase.descPh")} rows={3} className="textarea" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("phase.owner")} htmlFor="ph-owner">
              <select id="ph-owner" value={phaseOwner} onChange={(e) => setPhaseOwner(e.target.value)} className="select">
                {data.members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </Field>
            <Field label={t("phase.due")} htmlFor="ph-due">
              <input id="ph-due" type="date" value={phaseDue} onChange={(e) => setPhaseDue(e.target.value)} className="input" />
            </Field>
          </div>
        </div>
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title={t("project.deleteTitle")}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>{t("action.cancel")}</Button>
            <Button
              variant="danger"
              icon={Trash2}
              onClick={() => {
                actions.deleteProject(project.id);
                navigate("/projects");
              }}
            >
              {t("action.delete")}
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-soft">{t("project.deleteConfirm")}</p>
      </Modal>
    </>
  );
}

function PhaseRow({
  phase,
  index,
  last,
  owner,
  collaborators,
  approval,
  onApprove,
  onReject,
}: {
  phase: Phase;
  index: number;
  last: boolean;
  owner?: { name: string; color: string };
  collaborators: Array<{ id: string; name: string; color: string }>;
  approval?: Approval;
  onApprove: (ap: Approval) => void;
  onReject: (ap: Approval) => void;
}) {
  const { t, locale } = useI18n();
  const isLocked = phase.status === "locked";
  return (
    <li className="relative pb-3 ps-9 last:pb-0">
      {!last && <span className={cx("absolute start-[13px] top-8 -bottom-1 w-px", isLocked ? "bg-line" : "bg-line-strong")} aria-hidden />}
      <span
        className={cx(
          "absolute start-0 top-0.5 inline-flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-bold",
          phase.status === "completed"
            ? "border-good/30 bg-good-soft text-good"
            : phase.status === "in_progress"
              ? "border-brand-200 bg-brand-50 text-brand-700"
              : "border-line bg-canvas-deep text-faint"
        )}
        aria-hidden
      >
        {phase.status === "completed" ? <Check size={13} strokeWidth={2.4} /> : isLocked ? <Lock size={12} /> : index + 1}
      </span>
      <Card className={cx("px-4 py-3.5", isLocked && "bg-canvas/50")}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className={cx("text-md font-semibold", isLocked ? "text-muted" : "text-ink")}>{phase.name}</h3>
              <PhaseStatusPill status={phase.status} />
              <ApprovalPill state={phase.approval} />
            </div>
            <p className="mt-1 text-sm text-muted">{phase.description || t("common.none")}</p>
          </div>
          {approval && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Button variant="primary" size="sm" icon={Check} onClick={() => onApprove(approval)}>
                {t("action.approve")}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onReject(approval)}>
                {t("action.reject")}
              </Button>
            </div>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
          <span className="inline-flex items-center gap-1">
            <CalendarDays size={12} aria-hidden />
            {fmtDate(phase.due, locale)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Avatar member={owner} size="xs" />
            {owner?.name}
          </span>
          {collaborators.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Users size={12} aria-hidden />
              <AvatarGroup members={collaborators} size="xs" max={2} />
            </span>
          )}
          <span className="ms-auto inline-flex items-center gap-2">
            <Progress value={phase.progress} className="w-16" />
            <span className="font-semibold text-ink-soft">{fmtNumber(phase.progress, locale)}%</span>
          </span>
        </div>
      </Card>
    </li>
  );
}
