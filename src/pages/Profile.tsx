import { useMemo, useRef, useState } from "react";
import {
  Bell,
  Camera,
  Check,
  Clock,
  FileText,
  FolderKanban,
  Globe2,
  KeyRound,
  Laptop,
  ListChecks,
  Mail,
  ShieldCheck,
  Smartphone,
  UserRound,
} from "lucide-react";
import { useI18n, LOCALE_META } from "../lib/i18n";
import { useApp } from "../lib/store";
import { fmtNumber, relTime } from "../lib/dates";
import { getMetrics, memberMap } from "../lib/metrics";
import type { ActivityAction, Locale, PlanningModel, Profile as ProfileType } from "../lib/types";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Field,
  PageBody,
  PageHeader,
  Panel,
  Progress,
  Switch,
  cx,
  useToast,
} from "../components/ui";

const ACTION_ICON: Record<ActivityAction, typeof Check> = {
  created_board: ListChecks,
  updated_board: ListChecks,
  approved: Check,
  created_project: FolderKanban,
  completed_task: Check,
  message: Mail,
  created_risk: ShieldCheck,
};

const MODEL_LABEL: Record<PlanningModel, "profile.model.eisenhower" | "profile.model.kanban" | "profile.model.timeblock"> = {
  eisenhower: "profile.model.eisenhower",
  kanban: "profile.model.kanban",
  timeblock: "profile.model.timeblock",
};

export default function Profile() {
  const { t, locale, setLocale } = useI18n();
  const { data, actions } = useApp();
  const members = memberMap(data);
  const me = members.get(data.currentUserId);
  const m = getMetrics(data);
  const { show, node } = useToast();

  const [form, setForm] = useState<ProfileType>(data.profile);
  const [notif, setNotif] = useState(data.profile.notif);
  const [photo, setPhoto] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const myProjects = useMemo(
    () => data.projects.filter((p) => p.memberIds.includes(data.currentUserId)),
    [data.projects, data.currentUserId]
  );
  const myOpenTasks = data.tasks.filter(
    (task) => task.assigneeId === data.currentUserId && task.status !== "completed"
  ).length;
  const maxWorkload = Math.max(1, ...m.workload.map((w) => w.open));

  const update = <K extends keyof ProfileType>(key: K, value: ProfileType[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const save = () => {
    actions.saveProfile({ ...form, notif });
    show(t("profile.saved"));
  };

  const toggleNotif = (key: keyof ProfileType["notif"], value: boolean) =>
    setNotif((prev) => ({ ...prev, [key]: value }));

  return (
    <>
      <PageHeader
        eyebrow={t("nav.account")}
        title={t("profile.title")}
        subtitle={t("profile.subtitle")}
        actions={
          <Button variant="primary" icon={Check} onClick={save}>
            {t("profile.save")}
          </Button>
        }
      />
      <PageBody>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Panel title={t("profile.account")} icon={UserRound}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <span className="relative inline-flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-xl font-bold text-brand-700 ring-4 ring-white">
                    {photo ? (
                      <img src={photo} alt={form.name} className="h-full w-full object-cover" />
                    ) : (
                      form.name
                        .split(" ")
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join("")
                    )}
                  </span>
                  <div>
                    <div className="text-md font-semibold">{form.name || me?.name}</div>
                    <div className="text-xs text-muted">{form.jobTitle || me?.role}</div>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => setPhoto(String(reader.result));
                          reader.readAsDataURL(file);
                          e.target.value = "";
                        }}
                      />
                      <Button variant="secondary" size="sm" icon={Camera} onClick={() => fileRef.current?.click()}>
                        {t("profile.changePhoto")}
                      </Button>
                      <span className="text-2xs text-faint">{t("profile.photoHint")}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-line pt-4">
                <h3 className="label mb-3">{t("profile.accountInfo")}</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={t("profile.fullName")} htmlFor="pf-name">
                    <input
                      id="pf-name"
                      value={form.name}
                      onChange={(e) => update("name", e.target.value)}
                      className="input"
                    />
                  </Field>
                  <Field label={t("profile.email")} htmlFor="pf-email">
                    <input
                      id="pf-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => update("email", e.target.value)}
                      className="input"
                    />
                  </Field>
                  <Field label={t("profile.role")} htmlFor="pf-role">
                    <input
                      id="pf-role"
                      value={form.role}
                      onChange={(e) => update("role", e.target.value)}
                      className="input"
                    />
                  </Field>
                  <Field label={t("profile.department")} htmlFor="pf-department">
                    <input
                      id="pf-department"
                      value={form.department}
                      onChange={(e) => update("department", e.target.value)}
                      className="input"
                    />
                  </Field>
                  <Field label={t("profile.jobTitle")} htmlFor="pf-job">
                    <input
                      id="pf-job"
                      value={form.jobTitle}
                      onChange={(e) => update("jobTitle", e.target.value)}
                      className="input"
                    />
                  </Field>
                  <Field label={t("profile.company")} htmlFor="pf-company">
                    <input
                      id="pf-company"
                      value={form.company}
                      onChange={(e) => update("company", e.target.value)}
                      className="input"
                    />
                  </Field>
                </div>
              </div>
            </Panel>

            <Panel title={t("profile.language")} icon={Globe2}>
              <p className="mb-3 text-sm text-muted">{t("profile.languageDesc")}</p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {(Object.keys(LOCALE_META) as Locale[]).map((l) => {
                  const active = locale === l;
                  return (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLocale(l)}
                      aria-pressed={active}
                      className={cx(
                        "flex items-center justify-between gap-2 rounded-[10px] border px-3 py-2.5 text-start transition-colors",
                        active
                          ? "border-brand-400 bg-brand-50/70 ring-1 ring-brand-300"
                          : "border-line hover:border-line-strong hover:bg-canvas/60"
                      )}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold" dir={l === "fa" || l === "ar" ? "rtl" : "ltr"}>
                          {LOCALE_META[l].native}
                        </span>
                        <span className="block truncate text-2xs text-faint">{LOCALE_META[l].english}</span>
                      </span>
                      {active && <Check size={15} className="shrink-0 text-brand-600" aria-hidden />}
                    </button>
                  );
                })}
              </div>
            </Panel>

            <Panel title={t("profile.timePlanning")} icon={Clock}>
              <div className="space-y-2">
                {(Object.keys(MODEL_LABEL) as PlanningModel[]).map((model) => {
                  const active = form.planningModel === model;
                  const full = t(MODEL_LABEL[model]);
                  const [label, desc] = full.split(/: | — /);
                  return (
                    <button
                      key={model}
                      type="button"
                      onClick={() => update("planningModel", model)}
                      role="radio"
                      aria-checked={active}
                      className={cx(
                        "flex w-full items-start gap-3 rounded-[10px] border px-3.5 py-3 text-start transition-colors",
                        active ? "border-brand-400 bg-brand-50/60" : "border-line hover:border-line-strong"
                      )}
                    >
                      <span
                        className={cx(
                          "mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                          active ? "border-brand-600 bg-brand-600" : "border-line-strong bg-surface"
                        )}
                        aria-hidden
                      >
                        {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">{label}</span>
                        <span className="mt-0.5 block text-xs text-muted">{desc}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </Panel>

            <Panel title={t("profile.notifSettings")} icon={Bell}>
              <p className="mb-3 text-sm text-muted">{t("profile.notifSub")}</p>
              <h3 className="label mb-2">{t("profile.channels")}</h3>
              <div className="space-y-2">
                <NotifRow
                  icon={Bell}
                  title={t("profile.inAppNotif")}
                  desc={t("profile.inAppDesc")}
                  checked={notif.inApp}
                  onChange={(v) => toggleNotif("inApp", v)}
                  label={t("profile.inApp")}
                />
                <NotifRow
                  icon={Mail}
                  title={t("profile.emailNotif")}
                  desc={t("profile.emailDesc")}
                  checked={notif.email}
                  onChange={(v) => toggleNotif("email", v)}
                  label={t("profile.emailNotif")}
                />
                <NotifRow
                  icon={Smartphone}
                  title={t("profile.mobilePush")}
                  desc={t("profile.browserDesc")}
                  checked={false}
                  onChange={() => undefined}
                  label={t("profile.mobilePush")}
                  disabled
                />
              </div>
              <h3 className="label mb-2 mt-4">{t("profile.alertTypes")}</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                <NotifRow
                  title={t("profile.projectUpdates")}
                  checked={notif.projectUpdates}
                  onChange={(v) => toggleNotif("projectUpdates", v)}
                  label={t("profile.projectUpdates")}
                  compact
                />
                <NotifRow
                  title={t("profile.messageAlerts")}
                  checked={notif.messageAlerts}
                  onChange={(v) => toggleNotif("messageAlerts", v)}
                  label={t("profile.messageAlerts")}
                  compact
                />
                <NotifRow
                  title={t("profile.approvalAlerts")}
                  checked={notif.approvalAlerts}
                  onChange={(v) => toggleNotif("approvalAlerts", v)}
                  label={t("profile.approvalAlerts")}
                  compact
                />
                <NotifRow
                  title={t("profile.deadlineAlerts")}
                  checked={notif.deadlineAlerts}
                  onChange={(v) => toggleNotif("deadlineAlerts", v)}
                  label={t("profile.deadlineAlerts")}
                  compact
                />
              </div>
              <p className="mt-3 text-2xs leading-4 text-faint">{t("profile.prefNote")}</p>
            </Panel>
          </div>

          <div className="space-y-4">
            <Panel title={t("profile.workload")} icon={ListChecks}>
              <div className="mb-3 grid grid-cols-2 gap-2">
                <div className="rounded-[10px] bg-canvas/70 px-3 py-2.5">
                  <div className="text-xl font-bold leading-6">{fmtNumber(myOpenTasks, locale)}</div>
                  <div className="text-2xs text-muted">{t("profile.openTasks")}</div>
                </div>
                <div className="rounded-[10px] bg-canvas/70 px-3 py-2.5">
                  <div className="text-xl font-bold leading-6">{fmtNumber(myProjects.length, locale)}</div>
                  <div className="text-2xs text-muted">{t("profile.projects")}</div>
                </div>
              </div>
              <p className="mb-2.5 text-xs text-muted">{t("profile.workloadDesc")}</p>
              <ul className="space-y-2.5">
                {m.workload.map((w) => (
                  <li key={w.member.id} className="flex items-center gap-2.5">
                    <Avatar member={w.member} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-medium text-ink-soft">{w.member.name}</span>
                        <span className="shrink-0 text-2xs font-semibold text-muted">{fmtNumber(w.open, locale)}</span>
                      </span>
                      <Progress
                        value={(w.open / maxWorkload) * 100}
                        tone={w.open >= 4 ? "warn" : "brand"}
                        className="mt-1"
                      />
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel title={t("profile.myProjects")} icon={FolderKanban}>
              {myProjects.length === 0 ? (
                <p className="py-3 text-sm text-muted">{t("common.noData")}</p>
              ) : (
                <ul className="space-y-2">
                  {myProjects.slice(0, 5).map((p) => (
                    <li key={p.id} className="flex items-center gap-2 rounded-lg border border-line px-2.5 py-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-brand-50 text-brand-600">
                        <FolderKanban size={12} aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-xs font-medium text-ink-soft">{p.name}</span>
                      <span className="text-2xs text-faint">{t(`status.${p.status === "on_hold" ? "onHold" : p.status}` as "status.active")}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title={t("profile.security")} icon={ShieldCheck}>
              <p className="text-sm text-muted">{t("profile.securitySub")}</p>
              <ul className="mt-3 space-y-2">
                <SecurityRow icon={Laptop} title={t("profile.activeSessions")} hint="3" />
                <SecurityRow icon={KeyRound} title={t("profile.twoFactor")} hint={t("profile.manage")} />
                <SecurityRow icon={FileText} title={t("profile.auditLog")} hint={t("common.comingSoon")} />
              </ul>
              <p className="mt-3 text-2xs leading-4 text-faint">{t("profile.securityNote")}</p>
            </Panel>

            <Panel title={t("profile.recentActivity")} icon={Clock}>
              {data.activity.length === 0 ? (
                <p className="py-3 text-sm text-muted">{t("empty.noActivity")}</p>
              ) : (
                <ul className="space-y-3">
                  {data.activity.slice(0, 6).map((act) => {
                    const actor = members.get(act.actorId);
                    const Icon = ACTION_ICON[act.action];
                    return (
                      <li key={act.id} className="flex items-start gap-2.5">
                        <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-canvas-deep text-muted">
                          <Icon size={12} aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs leading-4 text-ink-soft">
                            <span className="font-semibold">{actor?.name ?? t("activity.someone")}</span>{" "}
                            {t(`activity.${act.action}` as "activity.approved")}
                          </p>
                          <p className="truncate text-2xs text-faint">
                            {act.target} · {relTime(act.at, locale)}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>
        </div>
      </PageBody>
      {node}
    </>
  );
}

function NotifRow({
  icon: Icon,
  title,
  desc,
  checked,
  onChange,
  label,
  compact,
  disabled,
}: {
  icon?: typeof Bell;
  title: string;
  desc?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  compact?: boolean;
  disabled?: boolean;
}) {
  return (
    <div
      className={cx(
        "flex items-center justify-between gap-3 rounded-[10px] border border-line",
        compact ? "px-3 py-2" : "px-3.5 py-2.5",
        disabled && "opacity-60"
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {Icon && (
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-canvas-deep text-muted">
            <Icon size={13} aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          <p className="text-sm font-medium leading-5">{title}</p>
          {desc && <p className="text-2xs leading-4 text-muted">{desc}</p>}
        </div>
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

function SecurityRow({ icon: Icon, title, hint }: { icon: typeof Bell; title: string; hint: string }) {
  return (
    <li className="flex items-center gap-2.5 rounded-[10px] border border-line px-3 py-2.5">
      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-canvas-deep text-muted">
        <Icon size={13} aria-hidden />
      </span>
      <span className="min-w-0 flex-1 truncate text-xs font-medium text-ink-soft">{title}</span>
      <Badge tone="muted">{hint}</Badge>
    </li>
  );
}
