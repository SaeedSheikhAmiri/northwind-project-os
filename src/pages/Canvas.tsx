import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  LayoutTemplate,
  Plus,
  Trash2,
} from "lucide-react";
import { useI18n } from "../lib/i18n";
import { useApp } from "../lib/store";
import { fmtNumber, relTime } from "../lib/dates";
import { projectMap } from "../lib/metrics";
import { TEMPLATES, buildTemplate, type TemplateKind } from "../lib/templates";
import type { Tone } from "../lib/types";
import {
  Button,
  Card,
  EmptyState,
  Field,
  IconButton,
  Modal,
  PageBody,
  PageHeader,
  cx,
} from "../components/ui";

const TONE_BG: Record<Tone, string> = {
  sage: "bg-[#e4f5ef] border-[#c9ebdf]",
  butter: "bg-[#faf2df] border-[#f0e2bf]",
  ice: "bg-[#e8effb] border-[#d2dff7]",
  lilac: "bg-[#f0ebfc] border-[#e2d9f8]",
  peach: "bg-[#fbe9e1] border-[#f5d6c9]",
  plain: "bg-white border-line",
};

export default function CanvasList() {
  const { t, locale } = useI18n();
  const { data, actions } = useApp();
  const navigate = useNavigate();
  const projects = projectMap(data);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [projectId, setProjectId] = useState("");
  const [kind, setKind] = useState<TemplateKind>("kickoff");

  const create = () => {
    if (!name.trim()) return;
    const { nodes, edges } = buildTemplate(kind, t);
    const id = actions.createBoard({ name: name.trim(), projectId: projectId || null, nodes, edges });
    setName("");
    setProjectId("");
    setKind("kickoff");
    setOpen(false);
    navigate(`/canvas/${id}`);
  };

  return (
    <>
      <PageHeader
        eyebrow={t("nav.insights")}
        title={t("canvas.title")}
        subtitle={t("canvas.subtitle")}
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setOpen(true)}>
            {t("canvas.newBoard")}
          </Button>
        }
      />
      <PageBody>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-md font-semibold">{t("canvas.boards")}</h2>
          <span className="text-xs text-faint">
            {t("canvas.boardCount", { n: fmtNumber(data.boards.length, locale) })}
          </span>
        </div>

        {data.boards.length === 0 ? (
          <EmptyState
            icon={LayoutTemplate}
            title={t("canvas.noBoards")}
            hint={t("canvas.noBoardsHint")}
            action={
              <Button variant="primary" icon={Plus} onClick={() => setOpen(true)}>
                {t("canvas.newBoard")}
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.boards.map((b) => {
              const project = b.projectId ? projects.get(b.projectId) : undefined;
              const preview = b.nodes.slice(0, 8);
              return (
                <Card key={b.id} className="group relative overflow-hidden">
                  <Link to={`/canvas/${b.id}`} className="block focus-visible:outline-none">
                    <div className="dot-grid relative h-[132px] overflow-hidden border-b border-line bg-canvas">
                      {preview.length === 0 && (
                        <span className="absolute inset-0 flex items-center justify-center text-xs text-faint">
                          {t("canvas.tpl.blank")}
                        </span>
                      )}
                      {preview.map((node) => (
                        <span
                          key={node.id}
                          className={cx("absolute rounded-[5px] border", TONE_BG[node.tone])}
                          style={{
                            left: node.x * 0.22,
                            top: node.y * 0.22,
                            width: node.w * 0.22,
                            height: node.h * 0.22,
                          }}
                          aria-hidden
                        />
                      ))}
                      <span className="absolute inset-0 bg-gradient-to-t from-canvas/40 to-transparent" aria-hidden />
                    </div>
                    <div className="px-4 pb-3 pt-3">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="min-w-0 truncate text-md font-semibold text-ink group-hover:text-brand-700">
                          {b.name}
                        </h3>
                        <ArrowUpRight size={15} className="mt-0.5 shrink-0 text-faint transition-colors group-hover:text-brand-600" aria-hidden />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
                        {project && (
                          <span className="truncate rounded-full bg-canvas-deep px-2 py-0.5 text-2xs font-medium text-ink-soft">
                            {project.name}
                          </span>
                        )}
                        <span>{t("canvas.nodeCount", { n: fmtNumber(b.nodes.length, locale) })}</span>
                        <span className="text-faint">·</span>
                        <span>{relTime(b.createdAt, locale)}</span>
                      </div>
                    </div>
                  </Link>
                  <IconButton
                    icon={Trash2}
                    label={t("canvas.deleteBoard")}
                    onClick={() => {
                      if (window.confirm(t("canvas.deleteConfirm"))) actions.deleteBoard(b.id);
                    }}
                    className="absolute end-2 top-2 bg-surface/90 text-faint opacity-0 shadow-card transition-opacity hover:text-bad focus-visible:opacity-100 group-hover:opacity-100"
                  />
                </Card>
              );
            })}
          </div>
        )}
      </PageBody>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t("canvas.createTitle")}
        width="max-w-2xl"
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>{t("action.cancel")}</Button>
            <Button variant="primary" icon={Plus} onClick={create} disabled={!name.trim()}>
              {t("canvas.createBtn")}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("canvas.boardName")} htmlFor="board-name">
              <input
                id="board-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("canvas.boardNamePh")}
                className="input"
              />
            </Field>
            <Field label={t("canvas.projectOptional")} htmlFor="board-project">
              <select
                id="board-project"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="select"
              >
                <option value="">{t("common.noProject")}</option>
                {data.projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </Field>
          </div>

          <div>
            <div className="label mb-2">{t("canvas.startTemplate")}</div>
            <div className="grid max-h-[46vh] gap-2 overflow-y-auto pe-1 sm:grid-cols-3">
              {TEMPLATES.map((tpl) => {
                const active = kind === tpl.kind;
                return (
                  <button
                    key={tpl.kind}
                    type="button"
                    onClick={() => setKind(tpl.kind)}
                    aria-pressed={active}
                    className={cx(
                      "flex flex-col rounded-[10px] border px-3 py-2.5 text-start transition-colors",
                      active
                        ? "border-brand-500 bg-brand-50/70 ring-1 ring-brand-400"
                        : "border-line bg-surface hover:border-line-strong hover:bg-canvas/50"
                    )}
                  >
                    <span className="flex items-center gap-1.5">
                      <LayoutTemplate size={13} className={active ? "text-brand-600" : "text-muted"} aria-hidden />
                      <span className="truncate text-xs font-semibold">{t(tpl.nameKey)}</span>
                    </span>
                    <span className="mt-1 line-clamp-2 text-[10.5px] leading-4 text-muted">{t(tpl.descKey)}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <p className="text-xs text-muted">{t("canvas.templateLabel")}: {t(TEMPLATES.find((x) => x.kind === kind)?.nameKey ?? "canvas.tpl.blank")}</p>
        </div>
      </Modal>
    </>
  );
}
