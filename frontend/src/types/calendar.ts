export type CalendarScope = 'COMPANY' | 'DEPARTMENT' | 'PERSONAL' | 'HOLIDAY';
export type EditableCalendarScope = 'COMPANY' | 'DEPARTMENT' | 'PERSONAL';
export type CalendarCategory = 'MEETING' | 'EVENT' | 'DEADLINE' | 'PERSONAL' | 'HOLIDAY' | 'ETC';
export type CalendarColor = 'indigo' | 'emerald' | 'amber' | 'rose' | 'violet' | 'sky';

export interface CalendarEvent {
  uid: string;
  id: number | null;
  source: 'EVENT' | 'HOLIDAY';
  scope: CalendarScope;
  department: string;
  category: CalendarCategory | string;
  color: CalendarColor | string;
  title: string;
  description: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  startTime: string; // HH:mm or ''
  endTime: string;   // HH:mm or ''
  allDay: boolean;
  location: string;
  creatorId: string;
  creatorName: string;
  editable: boolean;
}

export interface CalendarEventPayload {
  title: string;
  description?: string;
  scope: EditableCalendarScope;
  category: Exclude<CalendarCategory, 'HOLIDAY'>;
  color: CalendarColor;
  startDate: string;
  endDate: string;
  allDay: boolean;
  startTime?: string;
  endTime?: string;
  location?: string;
  notifyMembers?: boolean;
}
