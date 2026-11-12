import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarDays, FolderKanban, Plus, Search } from "lucide-react";
import { useI18n } from "../lib/i18n";
import { useApp } from "../lib/store";
import { addDays, daysUntil, fmtDate, fmtNumber, fmtPct, fromDateInput, isOverdue, toDateInput } from "../lib/dates";
import { getMetrics, memberMap, projectApprovedPct, projectProgress } from "../lib/metrics";
import type { Priority, ProjectStatus } from "../lib/types";
import {
  Avatar,
  AvatarGroup,
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageBody,
  PageHeader,
  Progress,
  Segmented,
  cx,
} from "../components/ui";
import { PriorityPill, ProjectStatusPill } from "../components/pills";

type Filter = "all" | ProjectStatus;

export default function Projects() {
  const { t, locale } = useI18n();
  const { data, actions } = useApp();
  const members = memberMap(data);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [ownerId, setOwnerId] = useState(data.currentUserId);
  const [due, setDue] = useState(toDateInput(addDays(30)));

  const metrics = getMetrics(data);
  const projects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.projects.filter((p) => {
      if (filter !== "all" && p.status !== filter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (members.get(p.ownerId)?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [data.projects, filter, query, members]);

  const reset = () => {
    setName("");
    setDescription("");
    setPriority("medium");
    setOwnerId(data.currentUserId);
    setDue(toDateInput(addDays(30)));
  };

  const submit = () => {
    if (!name.trim()) return;
    const id = actions.addProject({
      name: name.trim(),
      description: description.trim(),
      priority,
      ownerId,
      due: fromDateInput(due),
    });
    reset();
    setOpen(false);
    navigate(`/projects/${id}`);
  };

  const columns = t("projects.colProject");

  return (
    <>
      <PageHeader
        eyebrow={t("nav.workspace")}
        title={t("projects.title")}
        subtitle={t("projects.subtitle")}
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setOpen(true)}>
            {t("projects.new")}
          </Button>
        }
      />
      <PageBody>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
            <Search
              size={15}
              className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-faint"
              aria-hidden
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("projects.search")}
              aria-label={t("projects.search")}
              className="input h-9 ps-9"
            />
          </div>
          <div className="no-scrollbar max-w-full overflow-x-auto">
            <Segmented<Filter>
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: t("action.all") },
                { value: "active", label: t("status.active") },
                { value: "planning", label: t("status.planning") },
                { value: "on_hold", label: t("status.onHold") },
                { value: "completed", label: t("status.completed") },
              ]}
            />
          </div>
          <span className="ms-auto hidden text-xs text-faint sm:block">
            {fmtNumber(projects.length, locale)} / {fmtNumber(data.projects.length, locale)}
          </span>
        </div>

        {projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title={data.projects.length === 0 ? t("projects.empty") : t("projects.noMatch")}
            hint={data.projects.length === 0 ? t("projects.emptyHint") : undefined}
            action={
              data.projects.length === 0 ? (
                <Button variant="primary" icon={Plus} onClick={() => setOpen(true)}>
                  {t("projects.new")}
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="hidden min-w-0 grid-cols-[minmax(0,2.6fr)_110px_100px_160px_120px_150px] items-center gap-4 border-b border-line bg-canvas/60 px-5 py-2.5 md:grid">
              {[
                columns,
                t("projects.colStatus"),
                t("projects.colPriority"),
                t("projects.colOwner"),
                t("projects.colDeadline"),
                t("projects.colProgress"),
              ].map((label) => (
                <span key={label} className="label">
                  {label}
                </span>
              ))}
            </div>
            <div className="divide-line">
              {projects.map((p) => {
                const owner = members.get(p.ownerId);
                const team = p.memberIds
                  .map((id) => members.get(id))
                  .filter((m): m is NonNullable<typeof m> => Boolean(m));
                const progress = projectProgress(data, p);
                const approved = projectApprovedPct(data, p);
                const overdue = isOverdue(p.due) && p.status !== "completed";
                return (
                  <Link
                    key={p.id}
                    to={`/projects/${p.id}`}
                    className="row-hover grid grid-cols-2 items-center gap-x-4 gap-y-2.5 px-5 py-3.5 md:grid-cols-[minmax(0,2.6fr)_110px_100px_160px_120px_150px]"
                  >
                    <div className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-brand-50 text-brand-600">
                        <FolderKanban size={17} strokeWidth={1.8} aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-md font-semibold text-ink">{p.name}</span>
                        <span className="mt-0.5 block truncate text-xs text-muted" title={p.description}>
                          {p.description}
                        </span>
                      </span>
                      <span className="hidden shrink-0 items-center md:flex">
                        <AvatarGroup members={team} max={3} size="xs" />
                      </span>
                    </div>
                    <div className="md:block">
                      <ProjectStatusPill status={p.status} />
                    </div>
                    <div className="hidden md:block">
                      <PriorityPill priority={p.priority} />
                    </div>
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar member={owner} size="sm" />
                      <span className="truncate text-sm text-ink-soft">{owner?.name ?? t("common.none")}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-sm">
                      <CalendarDays size={13} className={cx("shrink-0", overdue ? "text-bad" : "text-faint")} aria-hidden />
                      <span className={cx("truncate", overdue ? "font-semibold text-bad" : "text-ink-soft")}>
                        {fmtDate(p.due, locale)}
                      </span>
                    </div>
                    <div className="col-span-2 min-w-0 md:col-span-1">
                      <div className="flex items-center gap-2">
                        <Progress value={progress} className="max-w-[78px]" />
                        <span className="shrink-0 text-xs font-semibold text-ink-soft">
                          {fmtPct(progress, locale)}
                        </span>
                      </div>
                      <span className="mt-1 block truncate text-2xs text-faint">
                        {t("exec.approvedPhases", { pct: fmtNumber(approved, locale) })}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Card>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted">
          <span>{t("exec.kpiActive")}: {fmtNumber(metrics.projectCounts.active, locale)}</span>
          <span>{t("exec.kpiAtRisk")}: {fmtNumber(metrics.atRisk.length, locale)}</span>
          <span>{t("exec.kpiPending")}: {fmtNumber(metrics.pending.length, locale)}</span>
        </div>
      </PageBody>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t("project.newTitle")}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t("action.cancel")}
            </Button>
            <Button variant="primary" icon={Plus} onClick={submit} disabled={!name.trim()}>
              {t("project.create")}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label={t("common.name")} htmlFor="np-name">
            <input
              id="np-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("project.namePh")}
              className="input"
            />
          </Field>
          <Field label={t("common.description")} htmlFor="np-desc">
            <textarea
              id="np-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("project.descPh")}
              rows={3}
              className="textarea"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("project.owner")} htmlFor="np-owner">
              <select
                id="np-owner"
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
                className="select"
              >
                {data.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("project.due")} htmlFor="np-due">
              <input
                id="np-due"
                type="date"
                value={due}
                onChange={(e) => setDue(e.target.value)}
                className="input"
              />
            </Field>
          </div>
          <Field label={t("project.priority")}>
            <Segmented<Priority>
              value={priority}
              onChange={setPriority}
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
