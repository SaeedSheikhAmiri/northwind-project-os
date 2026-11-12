import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  FileText,
  Hash,
  Lock,
  Paperclip,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useI18n } from "../lib/i18n";
import { useApp } from "../lib/store";
import { fmtNumber, relTime } from "../lib/dates";
import { memberMap } from "../lib/metrics";
import type { Channel } from "../lib/types";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Field,
  IconButton,
  Modal,
  PageBody,
  PageHeader,
  cx,
} from "../components/ui";

function fmtTime(iso: string, locale: string) {
  try {
    return new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleTimeString();
  }
}

export default function Messenger() {
  const { t, locale } = useI18n();
  const { data, actions } = useApp();
  const members = memberMap(data);
  const me = members.get(data.currentUserId);

  const channels = data.channels.filter((c) => c.kind === "channel");
  const dms = data.channels.filter((c) => c.kind === "dm");
  const [activeId, setActiveId] = useState(channels[0]?.id ?? data.channels[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(true);
  const [channelOpen, setChannelOpen] = useState(false);
  const [channelName, setChannelName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const active = data.channels.find((c) => c.id === activeId);
  const messages = useMemo(
    () =>
      data.messages
        .filter((m) => m.channelId === activeId)
        .sort((a, b) => +new Date(a.at) - +new Date(b.at)),
    [data.messages, activeId]
  );

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, activeId]);

  const match = (c: Channel) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    if (c.name.toLowerCase().includes(q)) return true;
    return c.kind === "dm" && (members.get(c.memberIds.find((id) => id !== data.currentUserId) ?? "")?.name.toLowerCase().includes(q) ?? false);
  };

  const visibleChannels = channels.filter(match);
  const visibleDms = dms.filter(match);

  const lastMessage = (id: string) =>
    data.messages
      .filter((m) => m.channelId === id)
      .sort((a, b) => +new Date(b.at) - +new Date(a.at))[0];

  const openChannel = (id: string) => {
    setActiveId(id);
    setAttachment(null);
    setDraft("");
    setListOpen(false);
  };

  const send = () => {
    if (!draft.trim() && !attachment) return;
    actions.sendMessage(activeId, draft, attachment ?? undefined);
    setDraft("");
    setAttachment(null);
  };

  const dmMember = (c: Channel) =>
    members.get(c.memberIds.find((id) => id !== data.currentUserId) ?? "");

  const createChannel = () => {
    if (!channelName.trim()) return;
    const id = actions.createChannel(channelName);
    setChannelName("");
    setChannelOpen(false);
    setActiveId(id);
    setListOpen(false);
  };

  return (
    <>
      <PageHeader
        eyebrow={t("nav.workspace")}
        title={t("messenger.title")}
        subtitle={t("messenger.subtitle")}
      />
      <PageBody>
        <Card className="flex h-[calc(100vh-11.5rem)] min-h-[540px] overflow-hidden">
          <aside
            className={cx(
              "w-full shrink-0 flex-col border-e border-line bg-canvas/40 lg:w-[260px]",
              listOpen ? "flex" : "hidden lg:flex"
            )}
          >
            <div className="border-b border-line px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-md font-semibold">{t("messenger.channels")}</h2>
                <IconButton icon={Plus} label={t("messenger.newChannel")} onClick={() => setChannelOpen(true)} />
              </div>
              <div className="relative mt-2.5">
                <Search size={14} className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("messenger.search")}
                  aria-label={t("messenger.search")}
                  className="input h-8 ps-8 text-xs"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-2 py-2.5">
              <div className="label px-2 pb-1.5">{t("messenger.channels")}</div>
              {visibleChannels.map((c) => (
                <ChannelItem
                  key={c.id}
                  channel={c}
                  active={c.id === activeId}
                  last={lastMessage(c.id)?.text}
                  at={lastMessage(c.id)?.at}
                  onSelect={() => openChannel(c.id)}
                />
              ))}
              {visibleChannels.length === 0 && (
                <p className="px-2 py-2 text-xs text-faint">{t("messenger.noResults")}</p>
              )}
              <div className="label mt-4 px-2 pb-1.5">{t("messenger.dms")}</div>
              {visibleDms.map((c) => (
                <ChannelItem
                  key={c.id}
                  channel={c}
                  active={c.id === activeId}
                  last={lastMessage(c.id)?.text}
                  at={lastMessage(c.id)?.at}
                  member={dmMember(c)}
                  onSelect={() => openChannel(c.id)}
                />
              ))}
              {visibleDms.length === 0 && (
                <p className="px-2 py-2 text-xs text-faint">{t("messenger.noResults")}</p>
              )}
            </div>
            <div className="border-t border-line px-3 py-2.5 text-2xs leading-4 text-faint">
              {me?.name}
            </div>
          </aside>

          <section className={cx("min-w-0 flex-1 flex-col", listOpen ? "hidden lg:flex" : "flex")}>
            {active ? (
              <>
                <header className="flex min-h-[56px] items-center gap-2.5 border-b border-line px-3.5 py-2.5">
                  <IconButton
                    icon={ArrowLeft}
                    label={t("action.back")}
                    onClick={() => setListOpen(true)}
                    className="dir-flip lg:hidden"
                  />
                  {active.kind === "channel" ? (
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-canvas-deep text-muted">
                      <Hash size={16} aria-hidden />
                    </span>
                  ) : (
                    <Avatar member={dmMember(active)} size="lg" />
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 dir="auto" className="truncate text-md font-semibold">
                      {active.kind === "channel" ? `#${active.name}` : active.name}
                    </h2>
                    <p className="truncate text-2xs text-faint">
                      {active.kind === "channel"
                        ? t("messenger.members", { n: fmtNumber(active.memberIds.length, locale) })
                        : dmMember(active)?.role}
                    </p>
                  </div>
                  <Badge tone={active.kind === "dm" ? "violet" : "info"} dot>
                    {active.kind === "dm" ? t("messenger.private") : t("messenger.internal")}
                  </Badge>
                </header>

                <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4">
                  <div className="mx-auto flex max-w-[760px] flex-col gap-3">
                    <div className="flex items-center gap-2 py-1">
                      <span className="h-px flex-1 bg-line" />
                      <span className="text-2xs font-semibold uppercase tracking-[0.08em] text-faint">
                        {t("messenger.today")}
                      </span>
                      <span className="h-px flex-1 bg-line" />
                    </div>
                    {messages.length === 0 && (
                      <p className="py-10 text-center text-sm text-muted">
                        {t("messenger.startConversation", { name: active.name })}
                      </p>
                    )}
                    {messages.map((m, i) => {
                      const author = members.get(m.authorId);
                      const own = m.authorId === data.currentUserId;
                      const prev = messages[i - 1];
                      const grouped = prev && prev.authorId === m.authorId &&
                        +new Date(m.at) - +new Date(prev.at) < 5 * 60_000;
                      return (
                        <div key={m.id} className={cx("flex items-end gap-2", own ? "flex-row-reverse" : "flex-row")}>
                          <span className={grouped ? "w-7 shrink-0" : "shrink-0"}>
                            {!grouped && <Avatar member={author} size="md" />}
                          </span>
                          <div className={cx("max-w-[78%] min-w-0", own ? "items-end text-end" : "items-start")}>
                            {!grouped && (
                              <div className={cx("mb-1 flex items-center gap-2 text-2xs text-faint", own && "justify-end")}>
                                <span className="font-semibold text-ink-soft">
                                  {own ? t("messenger.you") : author?.name}
                                </span>
                                <span>{fmtTime(m.at, locale)}</span>
                              </div>
                            )}
                            <div
                              className={cx(
                                "inline-block rounded-2xl px-3 py-2 text-start text-sm leading-5",
                                own
                                  ? "rounded-ee-md bg-brand-600 text-white"
                                  : "rounded-es-md border border-line bg-canvas text-ink"
                              )}
                            >
                              {m.text && (
                                <p dir="auto" className="whitespace-pre-wrap break-words">
                                  {m.text}
                                </p>
                              )}
                              {m.fileName && (
                                <span
                                  className={cx(
                                    "mt-1 flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs",
                                    own ? "bg-white/15" : "bg-surface border border-line"
                                  )}
                                >
                                  <FileText size={12} aria-hidden />
                                  <span className="truncate">{m.fileName}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-line px-3.5 py-3">
                  <input
                    ref={fileRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      setAttachment(e.target.files?.[0]?.name ?? null);
                      e.target.value = "";
                    }}
                  />
                  {attachment && (
                    <div className="mb-2 flex items-center gap-2 rounded-lg border border-line bg-canvas/60 px-2.5 py-1.5 text-xs">
                      <Paperclip size={12} aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{attachment}</span>
                      <button type="button" onClick={() => setAttachment(null)} className="text-faint hover:text-ink">
                        {t("action.cancel")}
                      </button>
                    </div>
                  )}
                  <div className="flex items-end gap-2">
                    <IconButton
                      icon={Paperclip}
                      label={t("messenger.attach")}
                      onClick={() => fileRef.current?.click()}
                      className="mb-0.5"
                    />
                    <input
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          send();
                        }
                      }}
                      placeholder={t("messenger.placeholder", { name: active.name })}
                      aria-label={t("messenger.placeholder", { name: active.name })}
                      className="input h-9 flex-1"
                    />
                    <Button variant="primary" icon={Send} onClick={send} disabled={!draft.trim() && !attachment}>
                      {t("action.send")}
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-muted">
                {t("messenger.pick")}
              </div>
            )}
          </section>

          {active && (
            <aside className="hidden w-[272px] shrink-0 flex-col border-s border-line bg-canvas/30 xl:flex">
              <div className="border-b border-line px-4 py-3.5">
                <h2 className="text-sm font-semibold">{t("messenger.info")}</h2>
              </div>
              <div className="flex-1 overflow-y-auto px-4 py-4">
                <div className="flex flex-col items-center text-center">
                  {active.kind === "channel" ? (
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                      <Hash size={22} aria-hidden />
                    </span>
                  ) : (
                    <Avatar member={dmMember(active)} size="xl" />
                  )}
                  <p dir="auto" className="mt-2 text-md font-semibold">{active.kind === "channel" ? `#${active.name}` : active.name}</p>
                  <p className="mt-0.5 text-2xs text-muted">
                    {active.kind === "channel"
                      ? t("messenger.members", { n: fmtNumber(active.memberIds.length, locale) })
                      : dmMember(active)?.role}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 rounded-[10px] border border-line bg-surface px-3 py-2.5">
                    <span className="flex items-center gap-1.5 text-xs text-muted">
                      <ShieldCheck size={13} aria-hidden />
                      {t("messenger.privacy")}
                    </span>
                    <span className="text-xs font-semibold">
                      {active.kind === "dm" ? t("messenger.private") : t("messenger.internal")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-[10px] border border-line bg-surface px-3 py-2.5">
                    <span className="flex items-center gap-1.5 text-xs text-muted">
                      <Lock size={13} aria-hidden />
                      {t("messenger.secure")}
                    </span>
                    <span className="text-2xs font-semibold text-good">•</span>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-2 flex items-center gap-1.5 text-2xs font-bold uppercase tracking-[0.08em] text-faint">
                    <Users size={12} aria-hidden />
                    {t("common.members")}
                  </div>
                  <ul className="space-y-1.5">
                    {active.memberIds.map((id) => {
                      const m = members.get(id);
                      if (!m) return null;
                      return (
                        <li key={id} className="flex items-center gap-2">
                          <Avatar member={m} size="sm" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-medium">{m.name}</span>
                            <span className="block truncate text-2xs text-faint">{m.role}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="mt-4 rounded-[10px] border border-dashed border-line-strong px-3 py-3">
                  <p className="flex items-center gap-1.5 text-2xs font-semibold text-ink-soft">
                    <Paperclip size={12} aria-hidden />
                    {t("messenger.attach")}
                  </p>
                  <p className="mt-1 text-2xs leading-4 text-muted">{t("messenger.attachHint")}</p>
                </div>
                <p className="mt-3 text-2xs leading-4 text-faint">{t("messenger.prototypeNote")}</p>
              </div>
            </aside>
          )}
        </Card>
      </PageBody>

      <Modal
        open={channelOpen}
        onClose={() => setChannelOpen(false)}
        title={t("messenger.newChannel")}
        description={t("messenger.newChannelDesc")}
        footer={
          <>
            <Button variant="ghost" onClick={() => setChannelOpen(false)}>{t("action.cancel")}</Button>
            <Button variant="primary" icon={Plus} onClick={createChannel} disabled={!channelName.trim()}>
              {t("messenger.createChannel")}
            </Button>
          </>
        }
      >
        <Field label={t("messenger.channelName")} htmlFor="ch-name">
          <input
            id="ch-name"
            value={channelName}
            onChange={(e) => setChannelName(e.target.value)}
            placeholder={t("messenger.channelNamePh")}
            className="input"
            onKeyDown={(e) => {
              if (e.key === "Enter") createChannel();
            }}
          />
        </Field>
      </Modal>
    </>
  );
}

function ChannelItem({
  channel,
  active,
  last,
  at,
  member,
  onSelect,
}: {
  channel: Channel;
  active: boolean;
  last?: string;
  at?: string;
  member?: { name: string; color: string };
  onSelect: () => void;
}) {
  const { t, locale } = useI18n();
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cx(
        "flex w-full items-center gap-2.5 rounded-[9px] px-2 py-2 text-start transition-colors",
        active ? "bg-brand-50 text-brand-900" : "hover:bg-surface"
      )}
    >
      {channel.kind === "channel" ? (
        <span className={cx("inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg", active ? "bg-white text-brand-600" : "bg-canvas-deep text-muted")}>
          <Hash size={14} aria-hidden />
        </span>
      ) : (
        <Avatar member={member} size="md" />
      )}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className={cx("truncate text-sm", active ? "font-semibold" : "font-medium text-ink-soft")}>
            {channel.kind === "channel" ? channel.name : member?.name ?? channel.name}
          </span>
          {at && <span className="shrink-0 text-[10px] text-faint">{relTime(at, locale)}</span>}
        </span>
        {last && (
          <span dir="auto" className="mt-0.5 block truncate text-2xs text-faint">
            {last}
          </span>
        )}
      </span>
      {channel.kind === "dm" && !last && (
        <span className="text-2xs text-faint">{t("messenger.dms")}</span>
      )}
    </button>
  );
}
