export type Ticket = {
  id: number;
  subject: string;
  status?: string;
  priority?: string;
  updated_on: string;
  last_note?: string;
  last_note_author?: string;
  description?: string;
  type?: 'Ação Necessária' | 'Aguardando Retorno' | 'Follow-up' | 'Escalated';
  done_ratio?: number;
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
