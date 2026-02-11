export type Ticket = {
  id: number;
  subject: string;
  status?: string;
  priority?: string;
  updated_on: string;
  last_note?: string;
  last_note_author?: string;
  description?: string;
  type?: 'Ação Necessária' | 'Aguardando Retorno' | 'Follow-up';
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
};
