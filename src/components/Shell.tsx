import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardCheck,
  FolderKanban,
  Gauge,
  Globe2,
  LayoutGrid,
  LogOut,
  Menu,
  MessagesSquare,
  RotateCcw,
  ShieldAlert,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { useI18n, LOCALE_META, type TKey } from "../lib/i18n";
import { useApp } from "../lib/store";
import { fmtNumber, relTime } from "../lib/dates";
import type { Locale, Notification } from "../lib/types";
import { cx } from "./ui";
import AiPanel from "./AiPanel";

const NAV: { section: TKey; items: { to: string; key: TKey; icon: LucideIcon }[] }[] = [
  {
    section: "nav.workspace",
    items: [
      { to: "/executive", key: "nav.executive", icon: Gauge },
      { to: "/projects", key: "nav.projects", icon: FolderKanban },
      { to: "/approvals", key: "nav.approvals", icon: ClipboardCheck },
      { to: "/risks", key: "nav.risks", icon: ShieldAlert },
      { to: "/calendar", key: "nav.calendar", icon: CalendarDays },
      { to: "/messenger", key: "nav.messenger", icon: MessagesSquare },
    ],
  },
  {
    section: "nav.insights",
    items: [
      { to: "/reports", key: "nav.reports", icon: BarChart3 },
      { to: "/canvas", key: "nav.canvas", icon: LayoutGrid },
    ],
  },
  {
    section: "nav.account",
    items: [{ to: "/profile", key: "nav.profile", icon: User }],
  },
];

function usePopover(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return ref;
}

function LanguageMenu({ onPick }: { onPick?: () => void }) {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = usePopover(() => setOpen(false));
  const meta = LOCALE_META[locale];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("shell.language")}
        onClick={() => setOpen((v) => !v)}
        className="flex h-9 w-full items-center gap-2 rounded-[9px] border border-transparent px-2 text-base font-medium text-ink-soft transition-colors hover:border-line hover:bg-surface"
      >
        <Globe2 size={17} strokeWidth={1.8} className="text-muted" aria-hidden />
        <span className="flex-1 text-start">{meta.native}</span>
        <ChevronDown size={14} className={cx("text-faint transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="menu top-full mt-1 w-[248px] p-1.5" role="listbox" aria-label={t("shell.language")}>
          {(Object.keys(LOCALE_META) as Locale[]).map((l) => (
            <button
              key={l}
              role="option"
              aria-selected={l === locale}
              onClick={() => {
                setLocale(l);
                setOpen(false);
                onPick?.();
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-base hover:bg-canvas"
            >
              <span className="flex-1 text-ink">{LOCALE_META[l].native}</span>
              <span className="text-xs text-faint">{LOCALE_META[l].english}</span>
              {l === locale && <Check size={15} className="text-brand-600" aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const NOTIF_TONE: Record<Notification["kind"], string> = {
  approval: "bg-violet-soft text-violet",
  risk: "bg-bad-soft text-bad",
  deadline: "bg-warn-soft text-warn",
  message: "bg-info-soft text-info",
  info: "bg-brand-50 text-brand-600",
};

function NotificationsMenu({ align = "end" }: { align?: "start" | "end" }) {
  const { t, locale } = useI18n();
  const { data, actions } = useApp();
  const [open, setOpen] = useState(false);
  const ref = usePopover(() => setOpen(false));
  const unread = data.notifications.filter((n) => !n.read).length;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label={t("shell.notifications")}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-canvas-deep"
      >
        <Bell size={18} strokeWidth={1.8} aria-hidden />
        {unread > 0 && (
          <span className="absolute end-1 top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-bad px-1 text-[9px] font-bold leading-none text-white ring-2 ring-[#f8f9fc]">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div
          className={cx(
            "menu top-full mt-2 w-[340px] max-w-[calc(100vw-32px)] overflow-hidden p-0",
            align === "end" ? "end-0" : "start-0"
          )}
        >
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-md font-bold">{t("notif.title")}</h3>
              {unread > 0 && (
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-2xs font-bold text-brand-700">
                  {t("notif.newCount", { n: fmtNumber(unread, locale) })}
                </span>
              )}
            </div>
            <span className="text-xs text-faint">{t("action.all")}</span>
          </div>
          <div className="max-h-[340px] overflow-y-auto">
            {data.notifications.length === 0 && (
              <p className="px-4 py-6 text-center text-sm text-muted">{t("notif.empty")}</p>
            )}
            {data.notifications.slice(0, 6).map((n) => (
              <button
                key={n.id}
                onClick={() => actions.markRead(n.id)}
                className="flex w-full items-start gap-3 border-b border-line/60 px-4 py-3 text-start transition-colors last:border-b-0 hover:bg-canvas/70"
              >
                <span
                  className={cx(
                    "mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                    NOTIF_TONE[n.kind]
                  )}
                >
                  <Bell size={14} strokeWidth={1.9} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cx("block truncate text-base", !n.read && "font-semibold")}>
                    {n.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-faint">
                    {relTime(n.at, locale)}
                  </span>
                </span>
                {!n.read && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-line px-3 py-2">
            <button
              onClick={actions.markAllRead}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-ink-soft hover:bg-canvas"
            >
              <Check size={14} aria-hidden /> {t("action.markAllRead")}
            </button>
            <Link
              to="/profile"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-50"
            >
              {t("action.viewAll")}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function Logo() {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid h-8 w-8 grid-cols-2 gap-[3px] rounded-[9px] bg-primary p-[7px]" aria-hidden>
        <span className="rounded-[1.5px] bg-white/95" />
        <span className="rounded-[1.5px] bg-white/55" />
        <span className="rounded-[1.5px] bg-white/55" />
        <span className="rounded-[1.5px] bg-white/95" />
      </span>
      <div className="min-w-0">
        <div className="truncate text-[17px] font-extrabold leading-tight tracking-[-0.02em] text-ink">
          {t("app.name")}
        </div>
        <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-faint">
          {t("nav.operations")}
        </div>
      </div>
    </div>
  );
}

function SidebarContent({
  onNavigate,
  toast,
}: {
  onNavigate?: () => void;
  toast: (msg: string) => void;
}) {
  const { t } = useI18n();
  const { data, actions } = useApp();
  const me = data.members.find((m) => m.id === data.currentUserId);

  return (
    <>
      <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-4">
        <Link to="/executive" onClick={onNavigate} aria-label={t("app.name")}>
          <Logo />
        </Link>
        <NotificationsMenu />
      </div>
      <div className="px-3 pt-1">
        <LanguageMenu onPick={onNavigate} />
      </div>
      <nav className="mt-3 flex-1 overflow-y-auto px-3 pb-4" aria-label="Main">
        {NAV.map((group) => (
          <div key={group.section} className="mb-4">
            <div className="label px-3 pb-1.5">{t(group.section)}</div>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  className={({ isActive }) => cx("nav-item", isActive && "nav-item-active")}
                >
                  <item.icon size={16} strokeWidth={1.9} aria-hidden />
                  <span className="truncate">{t(item.key)}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-line px-3 py-3">
        <Link
          to="/profile"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-[10px] px-1.5 py-1.5 transition-colors hover:bg-surface"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
            {me?.name
              .split(" ")
              .map((p) => p[0])
              .slice(0, 2)
              .join("")}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-base font-semibold">{me?.name}</span>
            <span className="block truncate text-xs text-muted">{me?.role}</span>
          </span>
          <button
            type="button"
            aria-label={t("shell.logout")}
            title={t("shell.logout")}
            onClick={(e) => {
              e.preventDefault();
              toast(t("common.demo"));
            }}
            className="icon-btn h-7 w-7"
          >
            <LogOut size={15} className="dir-flip" aria-hidden />
          </button>
        </Link>
        <button
          onClick={() => {
            actions.resetDemo();
            toast(t("shell.demoReset"));
          }}
          className="mt-1 flex w-full items-center gap-2.5 rounded-[9px] px-2 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
          title={t("shell.demoHint")}
        >
          <RotateCcw size={14} strokeWidth={1.9} aria-hidden />
          {t("action.resetDemo")}
        </button>
      </div>
    </>
  );
}

export default function Shell() {
  const { t } = useI18n();
  const [drawer, setDrawer] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const location = useLocation();
  const timer = useRef<number>();

  const showToast = (msg: string) => {
    setToast(msg);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 2400);
  };

  useEffect(() => {
    setDrawer(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawer]);

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-[264px] flex-col border-e border-line bg-[#f8f9fc] lg:flex">
        <SidebarContent toast={showToast} />
      </aside>

      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-line bg-[#f8f9fc]/95 px-4 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={t("shell.openMenu")}
            onClick={() => setDrawer(true)}
            className="icon-btn"
          >
            <Menu size={19} aria-hidden />
          </button>
          <Link to="/executive" aria-label={t("app.name")}>
            <Logo />
          </Link>
        </div>
        <div className="flex items-center gap-1">
          <NotificationsMenu />
        </div>
      </header>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/30 backdrop-blur-[1px] animate-fade-in"
            onClick={() => setDrawer(false)}
            aria-hidden
          />
          <aside className="drawer-panel relative flex h-full w-[290px] flex-col border-e border-line bg-[#f8f9fc] shadow-pop">
            <button
              type="button"
              aria-label={t("shell.closeMenu")}
              onClick={() => setDrawer(false)}
              className="icon-btn absolute end-3 top-4 z-10"
            >
              <X size={18} aria-hidden />
            </button>
            <SidebarContent onNavigate={() => setDrawer(false)} toast={showToast} />
          </aside>
        </div>
      )}

      <main className="min-h-screen pt-14 lg:ms-[264px] lg:pt-0">
        <div key={location.pathname} className="page-enter">
          <Outlet />
        </div>
      </main>

      <AiPanel />

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[120] flex justify-center px-4">
          <div className="rounded-full border border-line bg-ink px-4 py-2 text-sm font-medium text-white shadow-pop animate-fade-up">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
