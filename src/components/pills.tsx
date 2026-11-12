import { useI18n } from "../lib/i18n";
import type {
  ApprovalState,
  PhaseStatus,
  Priority,
  ProjectStatus,
  RiskStatus,
  TaskStatus,
} from "../lib/types";
import { Badge, type Tone } from "./ui";

const PROJECT_TONE: Record<ProjectStatus, Tone> = {
  active: "info",
  planning: "violet",
  on_hold: "warn",
  completed: "good",
};

const PROJECT_KEY = {
  active: "status.active",
  planning: "status.planning",
  on_hold: "status.onHold",
  completed: "status.completed",
} as const;

export function ProjectStatusPill({ status }: { status: ProjectStatus }) {
  const { t } = useI18n();
  return (
    <Badge tone={PROJECT_TONE[status]} dot>
      {t(PROJECT_KEY[status])}
    </Badge>
  );
}

const PRIORITY_TONE: Record<Priority, Tone> = {
  high: "warn",
  medium: "info",
  low: "muted",
};

const PRIORITY_KEY = {
  high: "priority.high",
  medium: "priority.medium",
  low: "priority.low",
} as const;

export function PriorityPill({ priority }: { priority: Priority }) {
  const { t } = useI18n();
  return <Badge tone={PRIORITY_TONE[priority]}>{t(PRIORITY_KEY[priority])}</Badge>;
}

export function ImpactPill({ impact }: { impact: Priority }) {
  const { t } = useI18n();
  return <Badge tone={PRIORITY_TONE[impact]}>{t(PRIORITY_KEY[impact])}</Badge>;
}

const PHASE_TONE: Record<PhaseStatus, Tone> = {
  in_progress: "info",
  locked: "muted",
  completed: "good",
};

const PHASE_KEY = {
  in_progress: "phase.inProgress",
  locked: "phase.locked",
  completed: "phase.completed",
} as const;

export function PhaseStatusPill({ status }: { status: PhaseStatus }) {
  const { t } = useI18n();
  return (
    <Badge tone={PHASE_TONE[status]} dot>
      {t(PHASE_KEY[status])}
    </Badge>
  );
}

const APPROVAL_TONE: Record<ApprovalState, Tone> = {
  pending: "warn",
  approved: "good",
  rejected: "bad",
  none: "muted",
};

const APPROVAL_KEY = {
  pending: "approval.pending",
  approved: "approval.approved",
  rejected: "approval.rejected",
  none: "approval.none",
} as const;

export function ApprovalPill({ state }: { state: ApprovalState }) {
  const { t } = useI18n();
  return <Badge tone={APPROVAL_TONE[state]}>{t(APPROVAL_KEY[state])}</Badge>;
}

const TASK_TONE: Record<TaskStatus, Tone> = {
  todo: "muted",
  in_progress: "info",
  blocked: "bad",
  completed: "good",
};

const TASK_KEY = {
  todo: "task.todo",
  in_progress: "task.inProgress",
  blocked: "task.blocked",
  completed: "task.completed",
} as const;

export function TaskStatusPill({ status }: { status: TaskStatus }) {
  const { t } = useI18n();
  return (
    <Badge tone={TASK_TONE[status]} dot>
      {t(TASK_KEY[status])}
    </Badge>
  );
}

const RISK_TONE: Record<RiskStatus, Tone> = {
  open: "bad",
  investigating: "warn",
  mitigated: "good",
};

const RISK_KEY = {
  open: "risk.open",
  investigating: "risk.investigating",
  mitigated: "risk.mitigated",
} as const;

export function RiskStatusPill({ status }: { status: RiskStatus }) {
  const { t } = useI18n();
  return (
    <Badge tone={RISK_TONE[status]} dot>
      {t(RISK_KEY[status])}
    </Badge>
  );
}
