import { KanbanData } from '@/types';

const API_BASE = 'http://localhost:8000/api';

export async function fetchCandidates() {
    const res = await fetch(`${API_BASE}/candidates`);
    return res.json();
}

export async function fetchActionRequired() {
    const res = await fetch(`${API_BASE}/action-required`);
    return res.json();
}

export async function fetchHistory() {
    const res = await fetch(`${API_BASE}/history`);
    return res.json();
}

export async function fetchKanbanData(): Promise<KanbanData> {
    const res = await fetch(`${API_BASE}/kanban`);
    return res.json();
}

export async function triggerAutomation(dryRun: boolean = true) {
    const res = await fetch(`${API_BASE}/trigger?dry_run=${dryRun}`, { method: 'POST' });
    return res.json();
}

// Local Tasks Endpoints
export async function fetchLocalTasks(): Promise<import('@/types').LocalTask[]> {
    const res = await fetch(`${API_BASE}/local-tasks`);
    return res.json();
}

export async function createLocalTask(task: Partial<import('@/types').LocalTask>) {
    const res = await fetch(`${API_BASE}/local-tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(task)
    });
    return res.json();
}

export async function updateLocalTask(id: string, updates: Partial<import('@/types').LocalTask>) {
    const res = await fetch(`${API_BASE}/local-tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
    });
    return res.json();
}

export async function deleteLocalTask(id: string) {
    const res = await fetch(`${API_BASE}/local-tasks/${id}`, {
        method: 'DELETE'
    });
    return res.json();
}

export async function reorderLocalTasks(orderedIds: string[]) {
    const res = await fetch(`${API_BASE}/local-tasks/reorder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ordered_ids: orderedIds }),
    });
    return res.json();
}

// Recurring Tasks Endpoints
export async function fetchRecurringTasks(): Promise<import('@/types').RecurringTask[]> {
    const res = await fetch(`${API_BASE}/recurring-tasks`);
    return res.json();
}

export async function createRecurringTask(task: {
    title: string;
    description?: string;
    priority: string;
    recurrence_type: 'weekdays' | 'monthdays';
    weekdays?: number[];
    monthdays?: number[];
}) {
    const res = await fetch(`${API_BASE}/recurring-tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(task)
    });
    return res.json();
}

export async function deleteRecurringTask(id: string) {
    const res = await fetch(`${API_BASE}/recurring-tasks/${id}`, {
        method: 'DELETE'
    });
    return res.json();
}
