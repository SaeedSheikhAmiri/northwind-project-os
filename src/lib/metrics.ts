import type { AppData, Member, Phase, Priority, Project, Risk, Task } from "./types";
import { isOverdue } from "./dates";

export function memberMap(d: AppData): Map<string, Member> {
  return new Map(d.members.map((m) => [m.id, m]));
}

export function projectMap(d: AppData): Map<string, Project> {
  return new Map(d.projects.map((p) => [p.id, p]));
}

export const phasesOf = (d: AppData, projectId: string): Phase[] =>
  d.phases
    .filter((p) => p.projectId === projectId)
    .sort((a, b) => +new Date(a.start) - +new Date(b.start));

export const tasksOf = (d: AppData, projectId: string): Task[] =>
  d.tasks.filter((t) => t.projectId === projectId);

export const activeRisksOf = (d: AppData, projectId: string): Risk[] =>
  d.risks.filter((r) => r.projectId === projectId && r.status !== "mitigated");

const RISK_PENALTY: Record<Priority, number> = { high: 12, medium: 6, low: 3 };

export function projectProgress(d: AppData, project: Project): number {
  const phases = phasesOf(d, project.id);
  if (phases.length === 0) {
    const tasks = tasksOf(d, project.id);
    if (!tasks.length) return 0;
    return Math.round((tasks.filter((t) => t.status === "completed").length / tasks.length) * 100);
  }
  return Math.round(phases.reduce((sum, p) => sum + p.progress, 0) / phases.length);
}

export function projectApprovedPct(d: AppData, project: Project): number {
  const phases = phasesOf(d, project.id);
  if (!phases.length) return 0;
  return Math.round((phases.filter((p) => p.approval === "approved").length / phases.length) * 100);
}

export function projectHealth(d: AppData, project: Project): number {
  if (project.status === "completed") return 100;
  const phases = phasesOf(d, project.id);
  const progress = phases.length
    ? phases.reduce((s, p) => s + p.progress, 0) / phases.length
    : projectProgress(d, project);
  const riskPenalty = activeRisksOf(d, project.id).reduce(
    (s, r) => s + RISK_PENALTY[r.impact],
    0
  );
  const overdue = tasksOf(d, project.id).filter(
    (t) => t.status !== "completed" && isOverdue(t.due)
  ).length;
  return Math.max(5, Math.min(100, Math.round(55 + progress * 0.45 - riskPenalty - overdue * 3)));
}

export function topRisk(d: AppData, projectId: string): Risk | undefined {
  const order: Priority[] = ["high", "medium", "low"];
  return activeRisksOf(d, projectId).sort(
    (a, b) => order.indexOf(a.impact) - order.indexOf(b.impact)
  )[0];
}

export function getMetrics(d: AppData) {
  const openTasks = d.tasks.filter((t) => t.status !== "completed");
  const openRisks = d.risks.filter((r) => r.status !== "mitigated");
  const overdue = openTasks.filter((t) => isOverdue(t.due));
  const pending = d.approvals.filter((a) => a.status === "pending");
  const approved = d.approvals.filter((a) => a.status === "approved");

  const health = new Map(d.projects.map((p) => [p.id, projectHealth(d, p)]));
  const atRisk = d.projects.filter(
    (p) => p.status !== "completed" && (health.get(p.id) ?? 0) < 50
  );

  const focus =
    d.projects.find((p) => p.status === "active" && p.priority === "high") ??
    d.projects.find((p) => p.status === "active") ??
    d.projects[0];
  const focusPhases = focus ? phasesOf(d, focus.id) : [];
  const focusApproved = focus ? projectApprovedPct(d, focus) : 0;

  const workload = d.members
    .map((m) => ({ member: m, open: openTasks.filter((t) => t.assigneeId === m.id).length }))
    .filter((w) => w.open > 0)
    .sort((a, b) => b.open - a.open);

  const contributors = new Set(openTasks.map((t) => t.assigneeId)).size;

  const taskCounts = {
    completed: d.tasks.filter((t) => t.status === "completed").length,
    in_progress: d.tasks.filter((t) => t.status === "in_progress").length,
    todo: d.tasks.filter((t) => t.status === "todo").length,
    blocked: d.tasks.filter((t) => t.status === "blocked").length,
  };

  const projectCounts = {
    active: d.projects.filter((p) => p.status === "active").length,
    planning: d.projects.filter((p) => p.status === "planning").length,
    on_hold: d.projects.filter((p) => p.status === "on_hold").length,
    completed: d.projects.filter((p) => p.status === "completed").length,
  };

  const blockersByImpact = {
    high: openRisks.filter((r) => r.impact === "high").length,
    medium: openRisks.filter((r) => r.impact === "medium").length,
    low: openRisks.filter((r) => r.impact === "low").length,
  };

  const completedPhases = d.phases.filter((p) => p.status === "completed").length;
  const totalPhases = d.phases.length;

  return {
    openTasks,
    openRisks,
    overdue,
    pending,
    approved,
    health,
    atRisk,
    focus,
    focusPhases,
    focusApproved,
    workload,
    contributors,
    taskCounts,
    projectCounts,
    blockersByImpact,
    completedPhases,
    totalPhases,
    needsAttention: atRisk.length,
    launchSoon: d.projects.filter(
      (p) => p.status === "active" && +new Date(p.due) - Date.now() < 45 * 86_400_000
    ).length,
  };
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function memberColor(d: AppData, id: string): string {
  return memberMap(d).get(id)?.color ?? "#4a51c2";
}

export function projectStatusTone(status: Project["status"]) {
  switch (status) {
    case "active":
      return "info";
    case "planning":
      return "violet";
    case "on_hold":
      return "warn";
    case "completed":
      return "good";
    default:
      return "muted";
  }
}
