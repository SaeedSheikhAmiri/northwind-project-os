import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  GitBranch,
  Maximize2,
  Minus,
  MousePointer2,
  Plus,
  Spline,
  Square,
  StickyNote,
  Trash2,
  TriangleAlert,
  Type,
  type LucideIcon,
} from "lucide-react";
import { useI18n, type TKey } from "../lib/i18n";
import { useApp } from "../lib/store";
import { fmtNumber, fmtPct, uid } from "../lib/dates";
import { projectMap } from "../lib/metrics";
import type { BoardNode, BoardNodeType, Tone } from "../lib/types";
import {
  Button,
  EmptyState,
  IconButton,
  PageBody,
  PageHeader,
  cx,
} from "../components/ui";

const STAGE_MIN_W = 2200;
const STAGE_MIN_H = 1400;

const TONE_STYLE: Record<Tone, string> = {
  sage: "bg-[#e4f5ef] border-[#bfe5d8]",
  butter: "bg-[#faf2df] border-[#eeddb6]",
  ice: "bg-[#e8effb] border-[#ccdbf5]",
  lilac: "bg-[#f0ebfc] border-[#ddcff5]",
  peach: "bg-[#fbe9e1] border-[#f2d0c0]",
  plain: "bg-white border-line",
};

const NODE_ICON: Record<BoardNodeType, LucideIcon> = {
  note: StickyNote,
  text: Type,
  task: CheckCircle2,
  decision: GitBranch,
  risk: TriangleAlert,
  approval: BadgeCheck,
  shape: Square,
};

const NODE_LABEL: Record<BoardNodeType, TKey> = {
  note: "canvas.tool.note",
  text: "canvas.tool.text",
  task: "canvas.tool.task",
  decision: "canvas.tool.decision",
  risk: "canvas.tool.risk",
  approval: "canvas.tool.approval",
  shape: "canvas.tool.shape",
};

const NODE_TONE: Record<BoardNodeType, Tone> = {
  note: "sage",
  text: "plain",
  task: "sage",
  decision: "lilac",
  risk: "peach",
  approval: "ice",
  shape: "ice",
};

const NODE_STATUS: Partial<Record<BoardNodeType, string>> = {
  task: "todo",
  decision: "pending",
  risk: "open",
  approval: "pending",
};

const STATUS_KEY = (status?: string): TKey | null =>
  status === "todo"
    ? "canvas.status.todo"
    : status === "open"
      ? "canvas.status.open"
      : status === "pending"
        ? "canvas.status.pending"
        : null;

type Tool = "select" | BoardNodeType | "connector";

const TOOLS: { tool: Tool; icon: LucideIcon; label: TKey }[] = [
  { tool: "select", icon: MousePointer2, label: "canvas.tool.select" },
  { tool: "note", icon: StickyNote, label: "canvas.tool.note" },
  { tool: "text", icon: Type, label: "canvas.tool.text" },
  { tool: "task", icon: CheckCircle2, label: "canvas.tool.task" },
  { tool: "decision", icon: GitBranch, label: "canvas.tool.decision" },
  { tool: "risk", icon: TriangleAlert, label: "canvas.tool.risk" },
  { tool: "approval", icon: BadgeCheck, label: "canvas.tool.approval" },
  { tool: "shape", icon: Square, label: "canvas.tool.shape" },
  { tool: "connector", icon: Spline, label: "canvas.tool.connector" },
];

export default function CanvasBoard() {
  const { id } = useParams();
  const { t, locale, dir } = useI18n();
  const { data, actions } = useApp();
  const navigate = useNavigate();
  const projects = projectMap(data);
  const board = data.boards.find((b) => b.id === id);

  const [tool, setTool] = useState<Tool>("select");
  const [selected, setSelected] = useState<string | null>(null);
  const [connectFrom, setConnectFrom] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [zoom, setZoom] = useState(0.8);
  const [live, setLive] = useState<{ id: string; x: number; y: number } | null>(null);
  const [name, setName] = useState(board?.name ?? "");

  const stageRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    setName(board?.name ?? "");
  }, [board?.name, board?.id]);

  const nodes = board?.nodes ?? [];
  const edges = board?.edges ?? [];
  const stageW = Math.max(STAGE_MIN_W, ...nodes.map((n) => n.x + n.w + 320));
  const stageH = Math.max(STAGE_MIN_H, ...nodes.map((n) => n.y + n.h + 320));

  const commitNodes = useCallback(
    (next: BoardNode[]) => {
      if (board) actions.updateBoard(board.id, { nodes: next });
    },
    [board, actions]
  );

  const commitName = () => {
    if (!board) return;
    const trimmed = name.trim();
    if (trimmed && trimmed !== board.name) actions.updateBoard(board.id, { name: trimmed });
    else setName(board.name);
  };

  const addNode = (type: BoardNodeType, cx0: number, cy0: number) => {
    if (!board) return;
    const meta: Record<BoardNodeType, { w: number; h: number }> = {
      note: { w: 248, h: 132 },
      text: { w: 288, h: 84 },
      task: { w: 264, h: 104 },
      decision: { w: 264, h: 104 },
      risk: { w: 264, h: 104 },
      approval: { w: 264, h: 104 },
      shape: { w: 208, h: 144 },
    };
    const size = meta[type];
    const node: BoardNode = {
      id: uid("n"),
      type,
      x: Math.max(20, cx0 - size.w / 2),
      y: Math.max(20, cy0 - size.h / 2),
      w: size.w,
      h: size.h,
      text: type === "note" || type === "text" || type === "shape" ? "" : t(NODE_LABEL[type]),
      tone: NODE_TONE[type],
      status: NODE_STATUS[type],
    };
    commitNodes([...nodes, node]);
    setSelected(node.id);
    setTool("select");
    setEditing(type === "note" || type === "text" || type === "shape" ? node.id : null);
    if (type === "note" || type === "text" || type === "shape") setDraft("");
  };

  const onStagePointerDown = (e: React.PointerEvent) => {
    if (!board || editing) return;
    if (e.target !== stageRef.current) return;
    if (tool === "select" || tool === "connector") {
      setSelected(null);
      setConnectFrom(null);
      return;
    }
    const rect = stageRef.current.getBoundingClientRect();
    addNode(tool, (e.clientX - rect.left) / zoom, (e.clientY - rect.top) / zoom);
  };

  const onNodePointerDown = (e: React.PointerEvent, node: BoardNode) => {
    if (!board || editing) return;
    e.stopPropagation();
    if (tool === "connector") return;
    setSelected(node.id);
    if (tool !== "select") return;
    dragRef.current = { id: node.id, sx: e.clientX, sy: e.clientY, ox: node.x, oy: node.y };
    setLive({ id: node.id, x: node.x, y: node.y });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onNodePointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    setLive({
      id: d.id,
      x: Math.max(0, d.ox + (e.clientX - d.sx) / zoom),
      y: Math.max(0, d.oy + (e.clientY - d.sy) / zoom),
    });
  };

  const onNodePointerUp = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const x = Math.max(0, d.ox + (e.clientX - d.sx) / zoom);
    const y = Math.max(0, d.oy + (e.clientY - d.sy) / zoom);
    dragRef.current = null;
    setLive(null);
    if (Math.abs(x - d.ox) > 0.5 || Math.abs(y - d.oy) > 0.5) {
      commitNodes(nodes.map((n) => (n.id === d.id ? { ...n, x, y } : n)));
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* pointer may already be released */
    }
  };

  const onNodeClick = (node: BoardNode) => {
    if (tool === "connector") {
      if (!connectFrom) setConnectFrom(node.id);
      else if (connectFrom !== node.id) {
        const exists = edges.some(
          (e) =>
            (e.from === connectFrom && e.to === node.id) ||
            (e.from === node.id && e.to === connectFrom)
        );
        if (!exists && board) {
          actions.updateBoard(board.id, {
            edges: [...edges, { id: uid("e"), from: connectFrom, to: node.id }],
          });
        }
        setConnectFrom(null);
      }
      return;
    }
    setSelected(node.id);
  };

  const beginEdit = (node: BoardNode) => {
    if (tool !== "select") return;
    setEditing(node.id);
    setDraft(node.text);
  };

  const commitEdit = () => {
    if (!editing || !board) return;
    const text = draft.trim();
    commitNodes(nodes.map((n) => (n.id === editing ? { ...n, text } : n)));
    setEditing(null);
    setDraft("");
  };

  const removeNode = useCallback(
    (nodeId: string) => {
      if (!board) return;
      actions.updateBoard(board.id, {
        nodes: nodes.filter((n) => n.id !== nodeId),
        edges: edges.filter((e) => e.from !== nodeId && e.to !== nodeId),
      });
      setSelected(null);
      setEditing(null);
    },
    [actions, board, edges, nodes]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT";
      if (typing) return;
      if (e.key === "Escape") {
        setEditing(null);
        setConnectFrom(null);
        setSelected(null);
        setTool("select");
      }
      if ((e.key === "Delete" || e.key === "Backspace") && selected) {
        e.preventDefault();
        removeNode(selected);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected, removeNode]);

  const fit = () => {
    const vp = viewportRef.current;
    if (!vp) return;
    const contentW = Math.max(520, ...nodes.map((n) => n.x + n.w)) + 160;
    const contentH = Math.max(360, ...nodes.map((n) => n.y + n.h)) + 160;
    const next = Math.min((vp.clientWidth - 32) / contentW, (vp.clientHeight - 32) / contentH, 1.2);
    setZoom(Math.max(0.3, Math.min(1.6, Number(next.toFixed(2)))));
    vp.scrollTo({ top: 0, left: 0 });
  };

  if (!board) {
    return (
      <>
        <PageHeader title={t("common.notFound")} subtitle={t("canvas.notFound")} />
        <PageBody>
          <EmptyState
            icon={Square}
            title={t("common.notFound")}
            action={
              <Link to="/canvas">
                <Button variant="secondary" icon={dir === "rtl" ? ArrowRight : ArrowLeft}>{t("canvas.back")}</Button>
              </Link>
            }
          />
        </PageBody>
      </>
    );
  }

  const project = board.projectId ? projects.get(board.projectId) : undefined;
  const nodeOf = (nid: string) => nodes.find((n) => n.id === nid);

  return (
    <>
      <PageHeader
        eyebrow={t("nav.canvas")}
        back={
          <Link
            to="/canvas"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-ink"
          >
            <ArrowLeft size={13} className="dir-flip" aria-hidden />
            {t("canvas.back")}
          </Link>
        }
        title={
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            aria-label={t("canvas.rename")}
            className="w-full max-w-md rounded-md border border-transparent bg-transparent px-1 py-0.5 -ms-1 text-2xl font-bold tracking-[-0.01em] text-ink hover:border-line focus:border-line-strong focus:bg-surface focus:outline-none"
          />
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {project && <span className="rounded-full bg-canvas-deep px-2 py-0.5 text-2xs font-medium text-ink-soft">{project.name}</span>}
            <span>{t("canvas.autosaved")}</span>
            <span className="text-faint">·</span>
            <span>{t("canvas.nodeCount", { n: fmtNumber(nodes.length, locale) })}</span>
          </span>
        }
        actions={
          <IconButton
            icon={Trash2}
            label={t("canvas.deleteBoard")}
            onClick={() => {
              if (window.confirm(t("canvas.deleteConfirm"))) {
                actions.deleteBoard(board.id);
                navigate("/canvas");
              }
            }}
            className="text-faint hover:text-bad"
          />
        }
      />

      <div className="mx-auto w-full max-w-[1240px] px-3 py-3 sm:px-5 sm:py-4">
        <div className="relative h-[calc(100vh-13.5rem)] min-h-[520px] overflow-hidden rounded-card border border-line bg-surface">
          <div
            ref={viewportRef}
            className="h-full w-full overflow-auto"
            dir="ltr"
            onPointerDown={onStagePointerDown}
          >
            <div style={{ width: stageW * zoom, height: stageH * zoom }} className="relative">
              <div
                ref={stageRef}
                className="dot-grid absolute left-0 top-0 origin-top-left bg-canvas"
                style={{ width: stageW, height: stageH, transform: `scale(${zoom})` }}
              >
                <svg
                  width={stageW}
                  height={stageH}
                  className="pointer-events-none absolute inset-0"
                  aria-hidden
                >
                  <defs>
                    <marker
                      id={`arrow-${board.id}`}
                      viewBox="0 0 10 10"
                      refX="9"
                      refY="5"
                      markerWidth="7"
                      markerHeight="7"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 0 L 10 5 L 0 10 z" fill="#9ba1b3" />
                    </marker>
                  </defs>
                  {edges.map((edge) => {
                    const from = nodeOf(edge.from);
                    const to = nodeOf(edge.to);
                    if (!from || !to) return null;
                    const x1 = from.x + from.w / 2;
                    const y1 = from.y + from.h / 2;
                    const x2 = to.x + to.w / 2;
                    const y2 = to.y + to.h / 2;
                    const mx = (x1 + x2) / 2;
                    const my = (y1 + y2) / 2 - Math.min(40, Math.abs(x2 - x1) * 0.12 + 18);
                    return (
                      <path
                        key={edge.id}
                        d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
                        fill="none"
                        stroke="#b6bbcb"
                        strokeWidth={1.6}
                        markerEnd={`url(#arrow-${board.id})`}
                      />
                    );
                  })}
                </svg>

                {nodes.length === 0 && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <p className="max-w-sm px-6 text-center text-sm text-faint">{t("canvas.emptyBoardHint")}</p>
                  </div>
                )}

                {nodes.map((node) => {
                  const pos = live && live.id === node.id ? live : node;
                  const isSelected = selected === node.id;
                  const isSource = connectFrom === node.id;
                  const isText = node.type === "text";
                  const Icon = NODE_ICON[node.type];
                  const statusKey = STATUS_KEY(node.status);
                  return (
                    <div
                      key={node.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${t(NODE_LABEL[node.type])}: ${node.text}`}
                      onPointerDown={(e) => onNodePointerDown(e, node)}
                      onPointerMove={onNodePointerMove}
                      onPointerUp={onNodePointerUp}
                      onClick={() => onNodeClick(node)}
                      onDoubleClick={() => beginEdit(node)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") beginEdit(node);
                      }}
                      className={cx(
                        "absolute flex flex-col rounded-[12px] border p-3 shadow-card transition-shadow",
                        TONE_STYLE[node.tone],
                        isText && "border-transparent bg-transparent shadow-none",
                        node.type === "shape" && "rounded-[18px]",
                        tool === "select" ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair",
                        isSelected && "ring-2 ring-brand-500 ring-offset-2",
                        isSource && "ring-2 ring-violet ring-offset-2"
                      )}
                      style={{ left: pos.x, top: pos.y, width: node.w, height: node.h }}
                    >
                      {node.type !== "shape" && (
                        <div className="mb-1 flex shrink-0 items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-ink-soft/70">
                          <Icon size={12} strokeWidth={2} aria-hidden />
                          {t(NODE_LABEL[node.type])}
                          {statusKey && (
                            <span className="ms-auto rounded-full bg-white/70 px-1.5 py-0.5 text-[9px] font-semibold normal-case tracking-normal text-ink-soft">
                              {t(statusKey)}
                            </span>
                          )}
                        </div>
                      )}
                      {editing === node.id ? (
                        <textarea
                          autoFocus
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          onBlur={commitEdit}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          onDoubleClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") {
                              setEditing(null);
                              setDraft("");
                            }
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              e.currentTarget.blur();
                            }
                          }}
                          dir={dir}
                          className="min-h-0 w-full flex-1 resize-none rounded-md bg-white/70 p-1 text-sm leading-5 text-ink outline-none ring-1 ring-brand-300"
                          placeholder={t("canvas.nodeTextPh")}
                        />
                      ) : (
                        <p
                          dir={dir}
                          className={cx(
                            "min-h-0 flex-1 overflow-hidden whitespace-pre-wrap break-words",
                            node.type === "text"
                              ? "text-[18px] font-semibold leading-6 text-ink"
                              : node.type === "shape"
                                ? "py-2 text-center text-sm font-medium text-ink-soft"
                                : "text-sm leading-5 text-ink-soft"
                          )}
                        >
                          {node.text || <span className="text-faint">{t("canvas.nodeTextPh")}</span>}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="absolute start-3 top-3 z-20 grid grid-cols-5 gap-0.5 rounded-[12px] border border-line bg-surface/95 p-1 shadow-pop backdrop-blur sm:flex sm:flex-col">
            {TOOLS.map((item) => {
              const active = tool === item.tool;
              return (
                <button
                  key={item.tool}
                  type="button"
                  onClick={() => {
                    setTool(item.tool);
                    setConnectFrom(null);
                    if (item.tool !== "select") setEditing(null);
                  }}
                  aria-label={t(item.label)}
                  aria-pressed={active}
                  title={t(item.label)}
                  className={cx(
                    "inline-flex h-9 w-9 items-center justify-center rounded-[8px] transition-colors",
                    active
                      ? "bg-brand-600 text-white shadow-sm"
                      : "text-muted hover:bg-canvas hover:text-ink"
                  )}
                >
                  <item.icon size={16} strokeWidth={1.9} aria-hidden />
                </button>
              );
            })}
          </div>

          <div className="absolute bottom-3 start-3 z-20 flex items-center gap-0.5 rounded-full border border-line bg-surface/95 p-1 shadow-pop backdrop-blur">
            <IconButton
              icon={Minus}
              label={t("canvas.zoomOut")}
              onClick={() => setZoom((z) => Math.max(0.3, Number((z - 0.1).toFixed(2))))}
              className="h-8 w-8"
            />
            <span className="min-w-[46px] text-center text-xs font-semibold text-ink-soft" aria-label={t("canvas.zoom")}>
              {fmtPct(zoom * 100, locale)}
            </span>
            <IconButton
              icon={Plus}
              label={t("canvas.zoomIn")}
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))))}
              className="h-8 w-8"
            />
            <span className="mx-0.5 h-5 w-px bg-line" aria-hidden />
            <IconButton icon={Maximize2} label={t("canvas.fit")} onClick={fit} className="h-8 w-8" />
          </div>

          {(tool === "connector" || editing) && (
            <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex justify-center px-4">
              <span className="rounded-full border border-line bg-surface/95 px-3 py-1.5 text-xs text-muted shadow-card backdrop-blur">
                {tool === "connector" ? t("canvas.connectorHint") : t("canvas.editNode")}
              </span>
            </div>
          )}

          <div className="pointer-events-none absolute end-3 bottom-3 z-10 hidden max-w-[260px] rounded-[10px] border border-line/70 bg-surface/85 px-3 py-2 text-2xs leading-4 text-muted shadow-card backdrop-blur md:block">
            {t("canvas.hint")}
          </div>
        </div>
      </div>
    </>
  );
}
