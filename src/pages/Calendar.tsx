import { useMemo, useState } from "react";
import {
  CalendarDays,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Mail,
  Plus,
  Video,
} from "lucide-react";
import { useI18n } from "../lib/i18n";
import { useApp } from "../lib/store";
import {
  addDays,
  fmtDate,
  fmtDayNum,
  fmtNumber,
  fmtMonthTitle,
  fromDateInput,
  monthMatrix,
  sameDay,
  toDateInput,
  weekdayLabels,
} from "../lib/dates";
import { memberMap, projectMap } from "../lib/metrics";
import type { CalEvent } from "../lib/types";
import {
  Badge,
  Button,
  Card,
  Field,
  IconButton,
  Modal,
  PageBody,
  PageHeader,
  Panel,
  Segmented,
  cx,
} from "../components/ui";

type Kind = CalEvent["kind"];
type View = "month" | "list";

const KIND_TONE: Record<Kind, string> = {
  deadline: "bg-warn-soft text-warn",
  meeting: "bg-info-soft text-info",
  launch: "bg-brand-50 text-brand-700",
  review: "bg-violet-soft text-violet",
};

const KIND_DOT: Record<Kind, string> = {
  deadline: "bg-warn",
  meeting: "bg-info",
  launch: "bg-brand-500",
  review: "bg-violet",
};

export default function Calendar() {
  const { t, locale } = useI18n();
  const { data, actions } = useApp();
  const projects = projectMap(data);
  const members = memberMap(data);

  const today = new Date();
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(new Date(today));
  const [view, setView] = useState<View>("month");
  const [open, setOpen] = useState(false);
  const [connected, setConnected] = useState<Record<string, boolean>>({
    google: true,
    gmail: false,
    outlook: false,
    teams: false,
  });

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(toDateInput(addDays(1)));
  const [time, setTime] = useState("10:00");
  const [kind, setKind] = useState<Kind>("meeting");
  const [projectId, setProjectId] = useState("");

  const events = useMemo<CalEvent[]>(() => {
    const deadlines: CalEvent[] = data.projects.map((p) => ({
      id: `due_${p.id}`,
      title: `${p.name} · ${t("calendar.typeDeadline")}`,
      date: p.due,
      kind: "deadline",
      projectId: p.id,
    }));
    return [...data.events, ...deadlines].sort((a, b) => +new Date(a.date) - +new Date(b.date));
  }, [data.events, data.projects, t]);

  const { labels, weekStart } = weekdayLabels(locale);
  const weeks = monthMatrix(viewDate.getFullYear(), viewDate.getMonth(), weekStart);
  const dayEvents = (d: Date) => events.filter((e) => sameDay(e.date, d));
  const selectedEvents = events.filter((e) => sameDay(e.date, selected));
  const monthLabel = fmtMonthTitle(viewDate, locale);

  const shiftMonth = (delta: number) =>
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + delta, 1));

  const goToday = () => {
    setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelected(new Date(today));
  };

  const openNew = () => {
    setTitle("");
    setDate(toDateInput(selected.toISOString()));
    setTime("10:00");
    setKind("meeting");
    setProjectId("");
    setOpen(true);
  };

  const submit = () => {
    if (!title.trim()) return;
    actions.addEvent({
      title: title.trim(),
      date: fromDateInput(date),
      time,
      kind,
      projectId: projectId || undefined,
    });
    setOpen(false);
  };

  const connections = [
    {
      key: "google",
      name: t("calendar.connectGoogle"),
      desc: t("calendar.connectGoogleDesc"),
      icon: CalendarDays,
      tone: "text-info bg-info-soft",
    },
    {
      key: "gmail",
      name: t("calendar.connectGmail"),
      desc: t("calendar.connectGmailDesc"),
      icon: Mail,
      tone: "text-bad bg-bad-soft",
    },
    {
      key: "outlook",
      name: t("calendar.connectOutlook"),
      desc: t("calendar.connectOutlookDesc"),
      icon: CalendarClock,
      tone: "text-brand-700 bg-brand-50",
    },
    {
      key: "teams",
      name: t("calendar.connectTeams"),
      desc: t("calendar.connectTeamsDesc"),
      icon: Video,
      tone: "text-violet bg-violet-soft",
    },
  ];

  const upcoming = events
    .filter((e) => +new Date(e.date) >= +new Date(new Date().setHours(0, 0, 0, 0)))
    .slice(0, 30);

  return (
    <>
      <PageHeader
        eyebrow={t("nav.workspace")}
        title={t("calendar.title")}
        subtitle={t("calendar.subtitle")}
        actions={
          <Button variant="primary" icon={Plus} onClick={openNew}>
            {t("calendar.newEvent")}
          </Button>
        }
      />
      <PageBody>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
              <div className="flex items-center gap-1.5">
                <IconButton icon={ChevronLeft} label={t("action.back")} onClick={() => shiftMonth(-1)} className="dir-flip" />
                <h2 className="min-w-[150px] text-center text-md font-semibold">{monthLabel}</h2>
                <IconButton icon={ChevronRight} label={t("action.next")} onClick={() => shiftMonth(1)} className="dir-flip" />
                <Button variant="ghost" size="sm" onClick={goToday} className="ms-1">
                  {t("action.today")}
                </Button>
              </div>
              <Segmented<View>
                value={view}
                onChange={setView}
                options={[
                  { value: "month", label: t("common.month") },
                  { value: "list", label: t("common.list") },
                ]}
              />
            </div>

            {view === "month" ? (
              <>
                <div className="grid grid-cols-7 border-b border-line bg-canvas/60">
                  {labels.map((label) => (
                    <div key={label} className="px-2 py-1.5 text-center text-2xs font-bold uppercase tracking-[0.06em] text-faint">
                      {label}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7">
                  {weeks.flat().map((day) => {
                    const list = dayEvents(day);
                    const outside = day.getMonth() !== viewDate.getMonth();
                    const isToday = sameDay(day, today);
                    const isSelected = sameDay(day, selected);
                    return (
                      <button
                        key={day.toISOString()}
                        type="button"
                        onClick={() => setSelected(day)}
                        aria-label={fmtDate(day.toISOString(), locale, "long")}
                        className={cx(
                          "group relative min-h-[88px] border-b border-e border-line p-1.5 text-start align-top transition-colors last:border-e-0 sm:min-h-[104px]",
                          outside ? "bg-canvas/40" : "bg-surface hover:bg-canvas/60",
                          isSelected && "bg-brand-50/70 hover:bg-brand-50/70"
                        )}
                      >
                        <span
                          className={cx(
                            "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold",
                            isToday
                              ? "bg-brand-600 text-white"
                              : outside
                                ? "text-faint"
                                : "text-ink-soft",
                            isSelected && !isToday && "ring-1 ring-brand-300"
                          )}
                        >
                          {fmtDayNum(day.toISOString(), locale)}
                        </span>
                        <div className="mt-1 hidden space-y-0.5 sm:block">
                          {list.slice(0, 2).map((e) => (
                            <span
                              key={e.id}
                              className={cx(
                                "block truncate rounded px-1.5 py-0.5 text-[10px] font-medium leading-4",
                                KIND_TONE[e.kind]
                              )}
                              title={e.title}
                            >
                              {e.time ? `${e.time} · ` : ""}
                              {e.title}
                            </span>
                          ))}
                          {list.length > 2 && (
                            <span className="block px-1 text-[10px] font-semibold text-faint">
                              {t("calendar.more", { n: fmtNumber(list.length - 2, locale) })}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1 px-0.5 sm:hidden" aria-hidden>
                          {list.slice(0, 3).map((e) => (
                            <span key={e.id} className={cx("h-1.5 w-1.5 rounded-full", KIND_DOT[e.kind])} />
                          ))}
                          {list.length > 3 && (
                            <span className="text-[9px] font-semibold leading-none text-faint">+{fmtNumber(list.length - 3, locale)}</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="divide-line">
                {upcoming.length === 0 && (
                  <p className="px-5 py-10 text-center text-sm text-muted">{t("empty.noEvents")}</p>
                )}
                {upcoming.map((e) => {
                  const project = e.projectId ? projects.get(e.projectId) : undefined;
                  return (
                    <div key={e.id} className="flex items-center gap-3 px-4 py-3">
                      <span className={cx("inline-flex h-2 w-2 shrink-0 rounded-full", KIND_DOT[e.kind])} aria-hidden />
                      <div className="w-28 shrink-0">
                        <div className="text-sm font-semibold text-ink-soft">{fmtDate(e.date, locale)}</div>
                        <div className="text-2xs text-faint">{e.time ?? "–"}</div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-ink">{e.title}</div>
                        <div className="truncate text-xs text-muted">{project?.name ?? t("common.noProject")}</div>
                      </div>
                      <Badge tone={e.kind === "deadline" ? "warn" : e.kind === "meeting" ? "info" : e.kind === "launch" ? "brand" : "violet"}>
                        {t(e.kind === "deadline" ? "calendar.typeDeadline" : e.kind === "meeting" ? "calendar.typeMeeting" : e.kind === "launch" ? "calendar.typeLaunch" : "calendar.typeReview")}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <div className="space-y-4">
            <Panel
              title={t("calendar.agenda")}
              icon={CalendarDays}
              action={<span className="text-xs font-medium text-faint">{fmtDate(selected.toISOString(), locale, "long")}</span>}
            >
              {selectedEvents.length === 0 ? (
                <p className="py-5 text-center text-sm text-muted">{t("calendar.noEventsDay")}</p>
              ) : (
                <ul className="space-y-2.5">
                  {selectedEvents.map((e) => {
                    const project = e.projectId ? projects.get(e.projectId) : undefined;
                    return (
                      <li key={e.id} className="flex gap-2.5 rounded-[10px] border border-line px-3 py-2.5">
                        <span className={cx("mt-1 inline-flex h-2 w-2 shrink-0 rounded-full", KIND_DOT[e.kind])} aria-hidden />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium leading-5 text-ink">{e.title}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-2xs text-muted">
                            {e.time && (
                              <span className="inline-flex items-center gap-1">
                                <Clock size={11} aria-hidden />
                                {e.time}
                              </span>
                            )}
                            {project && <span className="truncate">{project.name}</span>}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              <Button variant="secondary" size="sm" icon={Plus} onClick={openNew} className="mt-3 w-full justify-center">
                {t("calendar.newEvent")}
              </Button>
            </Panel>

            <Panel title={t("calendar.connections")} icon={CalendarClock}>
              <ul className="space-y-2">
                {connections.map((c) => {
                  const on = connected[c.key];
                  return (
                    <li key={c.key} className="rounded-[10px] border border-line px-3 py-2.5">
                      <div className="flex items-start gap-2.5">
                        <span className={cx("inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", c.tone)}>
                          <c.icon size={15} strokeWidth={1.9} aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-ink">{c.name}</p>
                          <p className="mt-0.5 text-2xs leading-4 text-muted">{c.desc}</p>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        {on ? (
                          <span className="inline-flex items-center gap-1 text-2xs font-semibold text-good">
                            <Check size={12} aria-hidden />
                            {t("calendar.connected")}
                          </span>
                        ) : (
                          <span className="text-2xs text-faint">{t("common.optional")}</span>
                        )}
                        <Button
                          variant={on ? "ghost" : "soft"}
                          size="sm"
                          onClick={() => setConnected((prev) => ({ ...prev, [c.key]: !prev[c.key] }))}
                        >
                          {on ? t("calendar.disconnect") : t("calendar.connectAction", { app: c.name })}
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-2xs leading-4 text-faint">{t("calendar.prototypeNote")}</p>
            </Panel>

            <Panel title={t("calendar.events")} icon={Clock}>
              <ul className="space-y-2">
                {events.slice(0, 4).map((e) => (
                  <li key={e.id} className="flex items-center gap-2 text-xs">
                    <span className={cx("h-1.5 w-1.5 rounded-full", KIND_DOT[e.kind])} aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-ink-soft">{e.title}</span>
                    <span className="shrink-0 text-2xs text-faint">
                      {e.projectId ? members.get(data.projects.find((p) => p.id === e.projectId)?.ownerId ?? "")?.name : ""}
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
        title={t("calendar.newEvent")}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>{t("action.cancel")}</Button>
            <Button variant="primary" icon={Plus} onClick={submit} disabled={!title.trim()}>
              {t("calendar.createEvent")}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label={t("calendar.eventTitle")} htmlFor="ev-title">
            <input
              id="ev-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("calendar.eventTitle")}
              className="input"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("calendar.eventDate")} htmlFor="ev-date">
              <input id="ev-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
            </Field>
            <Field label={t("calendar.eventTime")} htmlFor="ev-time">
              <input id="ev-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="input" />
            </Field>
          </div>
          <Field label={t("calendar.eventType")}>
            <Segmented<Kind>
              value={kind}
              onChange={setKind}
              options={[
                { value: "meeting", label: t("calendar.typeMeeting") },
                { value: "review", label: t("calendar.typeReview") },
                { value: "deadline", label: t("calendar.typeDeadline") },
                { value: "launch", label: t("calendar.typeLaunch") },
              ]}
            />
          </Field>
          <Field label={t("calendar.eventProject")} htmlFor="ev-project">
            <select id="ev-project" value={projectId} onChange={(e) => setProjectId(e.target.value)} className="select">
              <option value="">{t("common.noProject")}</option>
              {data.projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </Field>
        </div>
      </Modal>
    </>
  );
}
