import type { BoardEdge, BoardNode, Tone } from "./types";
import type { TKey } from "./i18n";
import { uid } from "./dates";

type T = (key: TKey, vars?: Record<string, string | number>) => string;

export type TemplateKind =
  | "blank"
  | "kickoff"
  | "relaunch"
  | "stakeholder"
  | "risk"
  | "funnel"
  | "team"
  | "content"
  | "approval";

export const TEMPLATES: { kind: TemplateKind; nameKey: TKey; descKey: TKey }[] = [
  { kind: "blank", nameKey: "canvas.tpl.blank", descKey: "canvas.tpl.blankDesc" },
  { kind: "kickoff", nameKey: "canvas.tpl.kickoff", descKey: "canvas.tpl.kickoffDesc" },
  { kind: "relaunch", nameKey: "canvas.tpl.relaunch", descKey: "canvas.tpl.relaunchDesc" },
  { kind: "stakeholder", nameKey: "canvas.tpl.stakeholder", descKey: "canvas.tpl.stakeholderDesc" },
  { kind: "risk", nameKey: "canvas.tpl.risk", descKey: "canvas.tpl.riskDesc" },
  { kind: "funnel", nameKey: "canvas.tpl.funnel", descKey: "canvas.tpl.funnelDesc" },
  { kind: "team", nameKey: "canvas.tpl.team", descKey: "canvas.tpl.teamDesc" },
  { kind: "content", nameKey: "canvas.tpl.content", descKey: "canvas.tpl.contentDesc" },
  { kind: "approval", nameKey: "canvas.tpl.approval", descKey: "canvas.tpl.approvalDesc" },
];

const NOTE_W = 260;
const NOTE_H = 132;
const CARD_W = 280;
const CARD_H = 106;

function build(kind: TemplateKind, t: T): { nodes: BoardNode[]; edges: BoardEdge[] } {
  if (kind === "blank") return { nodes: [], edges: [] };

  const nodes: BoardNode[] = [];
  const edges: BoardEdge[] = [];

  const addNote = (textKey: TKey, x: number, y: number, tone: Tone, w = NOTE_W, h = NOTE_H) => {
    nodes.push({ id: uid("n"), type: "note", x, y, w, h, text: t(textKey), tone });
  };

  const addCard = (
    type: BoardNode["type"],
    textKey: TKey,
    x: number,
    y: number,
    tone: Tone,
    status?: string,
    w = CARD_W,
    h = CARD_H
  ) => {
    nodes.push({ id: uid("n"), type, x, y, w, h, text: t(textKey), tone, status });
    return nodes[nodes.length - 1].id;
  };

  const connect = (from: string | undefined, to: string | undefined) => {
    if (from && to) edges.push({ id: uid("e"), from, to });
  };

  switch (kind) {
    case "kickoff": {
      addNote("node.goal", 60, 40, "sage");
      addNote("node.scope", 350, 40, "butter");
      addNote("node.owners", 640, 40, "ice");
      const decision = addCard("decision", "node.goNoGo", 60, 220, "lilac", "pending");
      const task1 = addCard("task", "node.draftBrief", 370, 220, "sage", "todo");
      const task2 = addCard("task", "node.scheduleCall", 680, 220, "sage", "todo");
      connect(nodes[0].id, decision);
      connect(decision, task1);
      connect(task1, task2);
      break;
    }
    case "relaunch": {
      addNote("node.audit", 60, 40, "ice");
      addNote("node.structure", 350, 40, "butter");
      addNote("node.contentSystem", 640, 40, "sage");
      const design = addCard("task", "node.designSystem", 60, 220, "sage", "todo");
      const buildCard = addCard("task", "node.buildSite", 370, 220, "sage", "todo");
      const risk = addCard("risk", "node.redirects", 680, 220, "peach", "open");
      connect(nodes[1].id, design);
      connect(design, buildCard);
      connect(buildCard, risk);
      break;
    }
    case "stakeholder": {
      addNote("node.stakeholderGroups", 60, 40, "ice");
      addNote("node.stakeholderNeeds", 350, 40, "butter");
      addNote("node.engagement", 640, 40, "lilac");
      const task = addCard("task", "node.interviews", 60, 220, "sage", "todo");
      const risk = addCard("risk", "node.lowBuyIn", 370, 220, "peach", "open");
      connect(nodes[0].id, task);
      connect(task, risk);
      break;
    }
    case "risk": {
      addNote("node.surfaceRisks", 60, 40, "butter");
      addNote("node.likelihood", 350, 40, "ice");
      addNote("node.impact", 640, 40, "peach");
      const task = addCard("task", "node.mitigation", 60, 220, "sage", "todo");
      const risk = addCard("risk", "node.vendor", 370, 220, "peach", "open");
      const decision = addCard("decision", "node.decideRisk", 680, 220, "lilac", "open");
      connect(nodes[0].id, task);
      connect(task, risk);
      connect(risk, decision);
      break;
    }
    case "funnel": {
      addNote("node.awareness", 60, 40, "ice");
      addNote("node.consideration", 350, 40, "butter");
      addNote("node.conversion", 640, 40, "sage");
      const task = addCard("task", "node.stageMetrics", 60, 220, "sage", "todo");
      const decision = addCard("decision", "node.primaryChannel", 370, 220, "lilac", "open");
      connect(nodes[0].id, task);
      connect(task, decision);
      break;
    }
    case "team": {
      addNote("node.capacity", 60, 40, "ice");
      addNote("node.topPriorities", 350, 40, "butter");
      addNote("node.weekFocus", 640, 40, "sage");
      const task = addCard("task", "node.rebalance", 60, 220, "sage", "todo");
      const risk = addCard("risk", "node.overload", 370, 220, "peach", "open");
      connect(nodes[0].id, task);
      connect(task, risk);
      break;
    }
    case "content": {
      addNote("node.coreThemes", 60, 40, "sage");
      addNote("node.channels", 350, 40, "ice");
      addNote("node.cadence", 640, 40, "butter");
      const task = addCard("task", "node.planPosts", 60, 220, "sage", "todo");
      const decision = addCard("decision", "node.primaryChannel", 370, 220, "lilac", "open");
      connect(task, decision);
      break;
    }
    case "approval": {
      addNote("node.draftReview", 60, 40, "sage");
      addNote("node.reviewers", 350, 40, "ice");
      addNote("node.criteria", 640, 40, "butter");
      const task = addCard("task", "node.circulate", 60, 220, "sage", "todo");
      const card = addCard("approval", "node.signOff", 370, 220, "lilac", "pending");
      const risk = addCard("risk", "node.lateFeedback", 680, 220, "peach", "open");
      connect(nodes[0].id, task);
      connect(task, card);
      connect(card, risk);
      break;
    }
  }

  return { nodes, edges };
}

export function buildTemplate(kind: TemplateKind, t: T) {
  return build(kind, t);
}
