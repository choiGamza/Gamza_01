import { apiClient } from './client';
import type { CalendarEvent, CalendarEventPayload } from '@/types/calendar';

export async function fetchCalendarEvents(start: string, end: string): Promise<CalendarEvent[]> {
  const res = await apiClient.get<{ data: CalendarEvent[] }>('/api/calendar/events', {
    params: { start, end },
  });
  return res.data.data ?? [];
}

export async function createCalendarEvent(payload: CalendarEventPayload): Promise<CalendarEvent> {
  const res = await apiClient.post<{ data: CalendarEvent }>('/api/calendar/events', payload);
  return res.data.data;
}

export async function updateCalendarEvent(
  id: number,
  payload: CalendarEventPayload,
): Promise<CalendarEvent> {
  const res = await apiClient.put<{ data: CalendarEvent }>(`/api/calendar/events/${id}`, payload);
  return res.data.data;
}

export async function deleteCalendarEvent(id: number): Promise<void> {
  await apiClient.delete(`/api/calendar/events/${id}`);
}
