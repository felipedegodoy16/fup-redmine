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
