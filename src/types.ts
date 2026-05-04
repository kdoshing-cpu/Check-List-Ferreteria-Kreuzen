export interface Task {
  id: string;
  title: string;
  description: string;
  links?: { label: string; url: string }[];
}

export interface Phase {
  id: string;
  title: string;
  subtitle: string;
  tasks: Task[];
}

export interface ChecklistState {
  [taskId: string]: boolean;
}
