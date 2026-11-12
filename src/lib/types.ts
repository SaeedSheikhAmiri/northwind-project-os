export type ID = string;
export type Locale = "en" | "fa" | "ar" | "nl" | "de" | "id" | "fr";

export type Member = {
  id: ID;
  name: string;
  role: string;
  color: string;
};

export type ProjectStatus = "active" | "planning" | "on_hold" | "completed";
export type Priority = "high" | "medium" | "low";
export type PhaseStatus = "in_progress" | "locked" | "completed";
export type ApprovalState = "pending" | "approved" | "rejected" | "none";

export type Project = {
  id: ID;
  name: string;
  description: string;
  status: ProjectStatus;
  priority: Priority;
  ownerId: ID;
  memberIds: ID[];
  start: string;
  due: string;
};

export type Phase = {
  id: ID;
  projectId: ID;
  name: string;
  description: string;
  status: PhaseStatus;
  approval: ApprovalState;
  start: string;
  due: string;
  ownerId: ID;
  collaboratorIds: ID[];
  progress: number;
};

export type TaskStatus = "todo" | "in_progress" | "blocked" | "completed";

export type Task = {
  id: ID;
  projectId: ID;
  phaseId?: ID;
  title: string;
  status: TaskStatus;
  due: string;
  assigneeId: ID;
  priority: Priority;
};

export type RiskStatus = "open" | "investigating" | "mitigated";

export type Risk = {
  id: ID;
  projectId: ID;
  title: string;
  impact: Priority;
  status: RiskStatus;
  ownerId: ID;
  createdAt: string;
};

export type Approval = {
  id: ID;
  title: string;
  projectId: ID;
  phaseId?: ID;
  status: "pending" | "approved" | "rejected";
  requestedById: ID;
  decidedById?: ID;
  requestedAt: string;
  decidedAt?: string;
};

export type BoardNodeType =
  | "note"
  | "text"
  | "task"
  | "decision"
  | "risk"
  | "approval"
  | "shape";

export type Tone = "sage" | "butter" | "ice" | "lilac" | "peach" | "plain";

export type BoardNode = {
  id: ID;
  type: BoardNodeType;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  tone: Tone;
  status?: string;
};

export type BoardEdge = { id: ID; from: ID; to: ID };

export type Board = {
  id: ID;
  name: string;
  projectId: ID | null;
  createdAt: string;
  nodes: BoardNode[];
  edges: BoardEdge[];
};

export type Channel = {
  id: ID;
  name: string;
  kind: "channel" | "dm";
  memberIds: ID[];
};

export type ChatMessage = {
  id: ID;
  channelId: ID;
  authorId: ID;
  text: string;
  at: string;
  fileName?: string;
};

export type CalEvent = {
  id: ID;
  title: string;
  date: string;
  time?: string;
  kind: "deadline" | "meeting" | "launch" | "review";
  projectId?: ID;
  manual?: boolean;
};

export type Notification = {
  id: ID;
  title: string;
  at: string;
  read: boolean;
  kind: "info" | "approval" | "risk" | "deadline" | "message";
};

export type ActivityAction =
  | "created_board"
  | "updated_board"
  | "approved"
  | "created_project"
  | "completed_task"
  | "message"
  | "created_risk";

export type Activity = {
  id: ID;
  actorId: ID;
  action: ActivityAction;
  target: string;
  at: string;
};

export type PlanningModel = "eisenhower" | "kanban" | "timeblock";

export type Profile = {
  name: string;
  email: string;
  role: string;
  department: string;
  jobTitle: string;
  company: string;
  planningModel: PlanningModel;
  notif: {
    email: boolean;
    inApp: boolean;
    projectUpdates: boolean;
    messageAlerts: boolean;
    approvalAlerts: boolean;
    deadlineAlerts: boolean;
  };
};

export type AppData = {
  version: number;
  workspace: { name: string; tagline: string };
  currentUserId: ID;
  members: Member[];
  projects: Project[];
  phases: Phase[];
  tasks: Task[];
  risks: Risk[];
  approvals: Approval[];
  boards: Board[];
  channels: Channel[];
  messages: ChatMessage[];
  events: CalEvent[];
  notifications: Notification[];
  activity: Activity[];
  profile: Profile;
};
