import { useEffect, useRef, useState } from "react";
import { Send, Sparkles, X } from "lucide-react";
import { useI18n } from "../lib/i18n";
import { useApp } from "../lib/store";
import { fmtNumber } from "../lib/dates";
import {
  getMetrics,
  memberMap,
  phasesOf,
  projectApprovedPct,
  topRisk,
} from "../lib/metrics";
import { cx } from "./ui";

type Intent = "attention" | "summary" | "risks" | "email" | "report" | "day" | "fallback";
type Bubble = { id: number; role: "user" | "ai"; text: string };

const CHIPS: { intent: Intent; key: Parameters<ReturnType<typeof useI18n>["t"]>[0] }[] = [
  { intent: "attention", key: "ai.q.attention" },
  { intent: "summary", key: "ai.q.summary" },
  { intent: "risks", key: "ai.q.risks" },
  { intent: "email", key: "ai.q.email" },
  { intent: "report", key: "ai.q.report" },
  { intent: "day", key: "ai.q.day" },
];

function detectIntent(text: string): Intent {
  const s = text.toLowerCase();
  if (/(risk|ریسک|خطر)/.test(s)) return "risks";
  if (/(email|mail|ایمیل|نامه)/.test(s)) return "email";
  if (/(report|گزارش)/.test(s)) return "report";
  if (/(day|plan|برنامه|روز)/.test(s)) return "day";
  if (/(summary|summar|خلاصه|پروژه)/.test(s)) return "summary";
  if (/(attention|urgent|توجه|فوری)/.test(s)) return "attention";
  return "fallback";
}

export default function AiPanel() {
  const { t, locale } = useI18n();
  const { data } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const bodyRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number>();
  const nextId = useRef(1);

  const metrics = getMetrics(data);
  const focus = metrics.focus;
  const members = memberMap(data);
  const top = focus ? topRisk(data, focus.id) : undefined;
  const focusPhases = focus ? phasesOf(data, focus.id) : [];
  const focusOpen = focus
    ? data.tasks.filter((task) => task.projectId === focus.id && task.status !== "completed").length
    : 0;
  const focusRisks = focus
    ? data.risks.filter((r) => r.projectId === focus.id && r.status !== "mitigated").length
    : 0;
  const n = (v: number) => fmtNumber(v, locale);

  const answer = (intent: Intent): string => {
    const pct = focus ? projectApprovedPct(data, focus) : 0;
    const riskList = metrics.openRisks
      .slice(0, 3)
      .map((r) => r.title)
      .join(locale === "fa" ? "، " : ", ");
    const owner = focus ? members.get(focus.ownerId)?.name ?? "—" : "—";
    const statusKey = focus
      ? ({
          active: "status.active",
          planning: "status.planning",
          on_hold: "status.onHold",
          completed: "status.completed",
        } as const)[focus.status]
      : ("status.planning" as const);

    switch (intent) {
      case "attention":
        if (!metrics.openRisks.length && !metrics.pending.length && !metrics.overdue.length) {
          return t("ai.answer.none");
        }
        return t("ai.answer.attention", {
          blockers: n(metrics.openRisks.length),
          pending: n(metrics.pending.length),
          overdue: n(metrics.overdue.length),
          risk: top?.title ?? metrics.openRisks[0]?.title ?? "—",
        });
      case "summary":
        return t("ai.answer.summary", {
          project: focus?.name ?? "—",
          status: t(statusKey),
          pct: n(pct),
          owner,
          phases: n(focusPhases.length),
          open: n(focusOpen),
          risks: n(focusRisks),
        });
      case "risks":
        if (!metrics.openRisks.length) return t("ai.answer.none");
        return t("ai.answer.risks", {
          risks: riskList,
          top: top?.title ?? metrics.openRisks[0].title,
        });
      case "email":
        return t("ai.answer.email", {
          owner,
          project: focus?.name ?? "—",
          pct: n(pct),
          open: n(focusOpen),
          me: data.profile.name,
        });
      case "report":
        return t("ai.answer.report", {
          projects: n(data.projects.length),
          tasks: n(data.tasks.length),
          pending: n(metrics.pending.length),
          blockers: n(metrics.openRisks.length),
          pct: n(pct),
        });
      case "day":
        return t("ai.answer.day", {
          project: focus?.name ?? "—",
          pending: n(metrics.pending.length),
          task: metrics.openTasks[0]?.title ?? "—",
          overdue: n(metrics.overdue.length),
        });
      default:
        return t("ai.answer.fallback");
    }
  };

  const ask = (text: string, intent?: Intent) => {
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    setBubbles((prev) => [...prev, { id: nextId.current++, role: "user", text: trimmed }]);
    setInput("");
    setPending(true);
    timer.current = window.setTimeout(() => {
      const reply = answer(intent ?? detectIntent(trimmed));
      setBubbles((prev) => [...prev, { id: nextId.current++, role: "ai", text: reply }]);
      setPending(false);
    }, 450);
  };

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [bubbles, pending, open]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t("shell.ai")}
          title={t("ai.title")}
          className="fixed bottom-5 end-5 z-40 grid h-11 w-11 place-items-center rounded-full bg-primary text-white shadow-float transition-transform duration-200 hover:scale-105 hover:bg-primary-deep"
        >
          <Sparkles size={19} aria-hidden />
        </button>
      )}

      {open && (
        <section
          className="fixed bottom-0 end-0 z-[90] flex h-[min(600px,100dvh)] w-full max-w-[400px] flex-col overflow-hidden border border-line bg-surface shadow-pop animate-fade-up sm:bottom-4 sm:end-4 sm:h-[560px] sm:rounded-card"
          aria-label={t("ai.title")}
        >
          <header className="flex items-center gap-3 border-b border-line px-4 py-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600">
              <Sparkles size={17} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-md font-bold">{t("ai.title")}</h2>
              <p className="truncate text-xs text-muted">{t("ai.intro")}</p>
            </div>
            <button
              type="button"
              aria-label={t("action.close")}
              onClick={() => setOpen(false)}
              className="icon-btn"
            >
              <X size={17} aria-hidden />
            </button>
          </header>

          <div ref={bodyRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="flex flex-wrap gap-1.5">
              {CHIPS.map((chip) => (
                <button
                  key={chip.intent}
                  onClick={() => ask(t(chip.key), chip.intent)}
                  className="rounded-full border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-soft transition-colors hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
                >
                  {t(chip.key)}
                </button>
              ))}
            </div>

            {bubbles.length === 0 && (
              <>
                <div className="rounded-xl border border-[#f0e2bf] bg-warn-soft/70 px-3 py-2.5 text-xs leading-5 text-warn">
                  {t("ai.note")}
                </div>
                <p className="pt-2 text-sm text-muted">{t("ai.greeting")}</p>
              </>
            )}

            <div className="space-y-3" aria-live="polite">
              {bubbles.map((b) => (
                <div
                  key={b.id}
                  className={cx("flex", b.role === "user" ? "justify-end" : "justify-start")}
                >
                  <div
                    className={cx(
                      "max-w-[86%] rounded-2xl px-3.5 py-2.5 text-sm leading-6",
                      b.role === "user"
                        ? "rounded-ee-md bg-primary text-white"
                        : "rounded-es-md bg-canvas text-ink"
                    )}
                  >
                    {b.text}
                  </div>
                </div>
              ))}
              {pending && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-es-md bg-canvas px-3.5 py-2.5 text-sm text-muted">
                    <span className="inline-flex gap-1">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-faint" />
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-faint [animation-delay:120ms]" />
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-faint [animation-delay:240ms]" />
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <form
            className="border-t border-line p-3"
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <div className="flex items-center gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("ai.placeholder")}
                aria-label={t("ai.placeholder")}
                className="input h-10"
              />
              <button
                type="submit"
                aria-label={t("action.send")}
                disabled={!input.trim() || pending}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-field bg-primary text-white transition-colors hover:bg-primary-deep disabled:opacity-40"
              >
                <Send size={16} className="dir-flip" aria-hidden />
              </button>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
