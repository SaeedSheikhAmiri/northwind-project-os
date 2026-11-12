import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { buildDemo, localizeDemoData } from "./demo";
import { demoText } from "./demo-locales";
import { useI18n } from "./i18n";
import { addDays, uid } from "./dates";
import type {
  Activity,
  ActivityAction,
  AppData,
  Board,
  BoardEdge,
  BoardNode,
  CalEvent,
  ID,
  Locale,
  Notification,
  Priority,
  Profile,
} from "./types";

const STORAGE_KEY = "northwind.data.v3";

function load(locale: Locale): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      if (parsed && parsed.version === 1 && parsed.projects)
        return localizeDemoData(parsed, locale);
    }
  } catch {
    /* fall through to demo */
  }
  return buildDemo(locale);
}

const makeActivity = (
  d: AppData,
  action: ActivityAction,
  target: string,
  at = new Date().toISOString()
): Activity => ({ id: uid("act"), actorId: d.currentUserId, action, target, at });

const makeNotification = (
  title: string,
  kind: Notification["kind"],
  at = new Date().toISOString()
): Notification => ({ id: uid("ntf"), title, at, read: false, kind });

type NewProjectInput = {
  name: string;
  description: string;
  priority: Priority;
  ownerId: ID;
  due: string;
};

type NewPhaseInput = {
  name: string;
  description: string;
  ownerId: ID;
  due: string;
};

type NewRiskInput = {
  title: string;
  projectId: ID;
  impact: Priority;
  ownerId: ID;
};

type NewBoardInput = {
  name: string;
  projectId: ID | null;
  nodes: BoardNode[];
  edges: BoardEdge[];
};

type NewEventInput = {
  title: string;
  date: string;
  time?: string;
  kind: CalEvent["kind"];
  projectId?: string;
};

export type Actions = {
  resetDemo: () => void;
  approve: (id: ID) => void;
  reject: (id: ID) => void;
  addProject: (input: NewProjectInput) => ID;
  deleteProject: (id: ID) => void;
  addPhase: (projectId: ID, input: NewPhaseInput) => void;
  addRisk: (input: NewRiskInput) => void;
  createBoard: (input: NewBoardInput) => ID;
  updateBoard: (id: ID, patch: Partial<Board>) => void;
  deleteBoard: (id: ID) => void;
  sendMessage: (channelId: ID, text: string, fileName?: string) => void;
  createChannel: (name: string) => ID;
  addEvent: (input: NewEventInput) => void;
  saveProfile: (patch: Partial<Profile>) => void;
  markAllRead: () => void;
  markRead: (id: ID) => void;
};

const AppContext = createContext<{ data: AppData; actions: Actions } | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { locale } = useI18n();
  const [data, setData] = useState<AppData>(() => load(locale));
  const localeRef = useRef(locale);

  useEffect(() => {
    if (localeRef.current === locale) return;
    localeRef.current = locale;
    setData((d) => localizeDemoData(d, locale));
  }, [locale]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {
        /* ignore quota errors */
      }
    }, 250);
    return () => window.clearTimeout(handle);
  }, [data]);

  const actions = useMemo<Actions>(() => {
    const notifText = (key: string, vars: Record<string, string>) =>
      demoText(locale, key).replace(/\{(\w+)\}/g, (_, name: string) => vars[name] ?? `{${name}}`);
    const approve = (id: ID) => {
      const now = new Date().toISOString();
      setData((d) => {
        const ap = d.approvals.find((a) => a.id === id);
        if (!ap || ap.status !== "pending") return d;

        let phases = d.phases.map((p) =>
          p.id === ap.phaseId
            ? { ...p, approval: "approved" as const, status: "completed" as const, progress: 100 }
            : p
        );

        if (ap.phaseId) {
          const list = phases
            .filter((p) => p.projectId === ap.projectId)
            .sort((a, b) => +new Date(a.start) - +new Date(b.start));
          const idx = list.findIndex((p) => p.id === ap.phaseId);
          const next = list[idx + 1];
          if (next) {
            phases = phases.map((p) =>
              p.id === next.id && p.status === "locked"
                ? { ...p, status: "in_progress" as const }
                : p
            );
          }
        }

        const projects = d.projects.map((pr) => {
          const ps = phases.filter((p) => p.projectId === pr.id);
          return ps.length > 0 && ps.every((p) => p.status === "completed")
            ? { ...pr, status: "completed" as const }
            : pr;
        });

        return {
          ...d,
          phases,
          projects,
          approvals: d.approvals.map((a) =>
            a.id === id
              ? { ...a, status: "approved" as const, decidedAt: now, decidedById: d.currentUserId }
              : a
          ),
          activity: [makeActivity(d, "approved", ap.title, now), ...d.activity],
          notifications: [makeNotification(notifText("notif.approved", { title: ap.title }), "approval", now), ...d.notifications],
        };
      });
    };

    const reject = (id: ID) => {
      const now = new Date().toISOString();
      setData((d) => {
        const ap = d.approvals.find((a) => a.id === id);
        if (!ap || ap.status !== "pending") return d;
        return {
          ...d,
          approvals: d.approvals.map((a) =>
            a.id === id
              ? { ...a, status: "rejected" as const, decidedAt: now, decidedById: d.currentUserId }
              : a
          ),
          phases: d.phases.map((p) =>
            p.id === ap.phaseId ? { ...p, approval: "rejected" as const } : p
          ),
          notifications: [
            makeNotification(notifText("notif.rework", { title: ap.title }), "approval", now),
            ...d.notifications,
          ],
        };
      });
    };

    const addProject = (input: NewProjectInput) => {
      const id = uid("proj");
      const now = new Date().toISOString();
      setData((d) => {
        const project = {
          id,
          name: input.name,
          description: input.description,
          status: "planning" as const,
          priority: input.priority,
          ownerId: input.ownerId,
          memberIds: Array.from(new Set([input.ownerId, d.currentUserId])),
          start: now,
          due: input.due,
        };
        return {
          ...d,
          projects: [project, ...d.projects],
          activity: [makeActivity(d, "created_project", input.name, now), ...d.activity],
        };
      });
      return id;
    };

    const deleteProject = (id: ID) => {
      setData((d) => ({
        ...d,
        projects: d.projects.filter((p) => p.id !== id),
        phases: d.phases.filter((p) => p.projectId !== id),
        tasks: d.tasks.filter((t) => t.projectId !== id),
        risks: d.risks.filter((r) => r.projectId !== id),
        approvals: d.approvals.filter((a) => a.projectId !== id),
        boards: d.boards.map((b) =>
          b.projectId === id ? { ...b, projectId: null } : b
        ),
        events: d.events.filter((e) => e.projectId !== id),
      }));
    };

    const addPhase = (projectId: ID, input: NewPhaseInput) => {
      setData((d) => {
        const existing = d.phases.filter((p) => p.projectId === projectId);
        const phase = {
          id: uid("ph"),
          projectId,
          name: input.name,
          description: input.description,
          status: existing.length === 0 ? ("in_progress" as const) : ("locked" as const),
          approval: "pending" as const,
          start: new Date().toISOString(),
          due: input.due,
          ownerId: input.ownerId,
          collaboratorIds: [],
          progress: 0,
        };
        return { ...d, phases: [...d.phases, phase] };
      });
    };

    const addRisk = (input: NewRiskInput) => {
      const now = new Date().toISOString();
      setData((d) => ({
        ...d,
        risks: [
          {
            id: uid("risk"),
            projectId: input.projectId,
            title: input.title,
            impact: input.impact,
            status: "open" as const,
            ownerId: input.ownerId,
            createdAt: now,
          },
          ...d.risks,
        ],
        activity: [makeActivity(d, "created_risk", input.title, now), ...d.activity],
        notifications: [makeNotification(notifText("notif.newRisk", { title: input.title }), "risk", now), ...d.notifications],
      }));
    };

    const createBoard = (input: NewBoardInput) => {
      const id = uid("board");
      const now = new Date().toISOString();
      setData((d) => ({
        ...d,
        boards: [
          { id, name: input.name, projectId: input.projectId, createdAt: now, nodes: input.nodes, edges: input.edges },
          ...d.boards,
        ],
        activity: [makeActivity(d, "created_board", input.name, now), ...d.activity],
      }));
      return id;
    };

    const updateBoard = (id: ID, patch: Partial<Board>) => {
      setData((d) => ({
        ...d,
        boards: d.boards.map((b) => (b.id === id ? { ...b, ...patch } : b)),
      }));
    };

    const deleteBoard = (id: ID) => {
      setData((d) => ({ ...d, boards: d.boards.filter((b) => b.id !== id) }));
    };

    const sendMessage = (channelId: ID, text: string, fileName?: string) => {
      const body = text.trim();
      if (!body && !fileName) return;
      const now = new Date().toISOString();
      setData((d) => {
        const channel = d.channels.find((c) => c.id === channelId);
        return {
          ...d,
          messages: [
            ...d.messages,
            { id: uid("msg"), channelId, authorId: d.currentUserId, text: body, at: now, fileName },
          ],
          activity: [
            makeActivity(d, "message", channel ? `#${channel.name}` : "", now),
            ...d.activity,
          ],
        };
      });
    };

    const createChannel = (name: string) => {
      const id = uid("ch");
      setData((d) => ({
        ...d,
        channels: [
          ...d.channels,
          { id, name: name.trim().toLowerCase().replace(/\s+/g, "-"), kind: "channel" as const, memberIds: d.members.map((m) => m.id) },
        ],
      }));
      return id;
    };

    const addEvent = (input: NewEventInput) => {
      setData((d) => ({
        ...d,
        events: [
          ...d.events,
          { id: uid("ev"), title: input.title, date: input.date, time: input.time, kind: input.kind, projectId: input.projectId, manual: true },
        ],
      }));
    };

    const saveProfile = (patch: Partial<Profile>) => {
      setData((d) => ({ ...d, profile: { ...d.profile, ...patch } }));
    };

    const markAllRead = () => {
      setData((d) => ({
        ...d,
        notifications: d.notifications.map((n) => ({ ...n, read: true })),
      }));
    };

    const markRead = (id: ID) => {
      setData((d) => ({
        ...d,
        notifications: d.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }));
    };

    const resetDemo = () => setData(buildDemo(locale));

    return {
      resetDemo,
      approve,
      reject,
      addProject,
      deleteProject,
      addPhase,
      addRisk,
      createBoard,
      updateBoard,
      deleteBoard,
      sendMessage,
      createChannel,
      addEvent,
      saveProfile,
      markAllRead,
      markRead,
    };
  }, [locale]);

  const value = useMemo(() => ({ data, actions }), [data, actions]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

export function useNewDue(days = 14) {
  return addDays(days);
}
