export type Ticket = {
  id: number;
  subject: string;
  status?: string;
  priority?: string;
  updated_on: string;
  last_note?: string;
  last_note_author?: string;
  description?: string;
  type?: 'Ação Necessária' | 'Aguardando Retorno' | 'Follow-up' | 'Escalated' | 'Prazo em Atenção';
  done_ratio?: number;
  due_date?: string;
  parent?: { id: number; subject: string };
  children?: { id: number; subject: string }[];
  relations?: { id: number; subject: string; relation_type: string }[];
};

export type HistoryRecord = {
  id: number;
  subject: string;
  timestamp: string;
  action: string;
};

export type KanbanData = {
  action_required: Ticket[];
  waiting_return: Ticket[];
  followup_needed: Ticket[];
  escalated: Ticket[];
};

export type TicketStatus = {
  id: number;
  name: string;
};

export type LocalTask = {
  id: string;
  title: string;
  description?: string;
  status: 'pending' | 'in-progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  scheduled_date: string;
  created_at: string;
  completed_at: string | null;
  recurring_task_id?: string | null;
  sort_order?: number;
};

export type RecurringTask = {
  id: string;
  title: string;
  description?: string;
  priority: 'low' | 'medium' | 'high';
  recurrence_type: 'weekdays' | 'monthdays';
  weekdays: number[];   // 0=Mon … 6=Sun
  monthdays: number[];  // 1-31
  created_at: string;
};
