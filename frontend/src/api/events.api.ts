import { apiClient } from './client';
import { EventItem, EventPayload, EventSearchParams } from '../types';

export async function getEventsApi(includePast = false): Promise<EventItem[]> {
  const { data } = await apiClient.get<{ events: EventItem[] }>('/events', {
    params: includePast ? { includePast: 'true' } : undefined,
  });
  return data.events;
}

export async function searchEventsApi(params: EventSearchParams): Promise<EventItem[]> {
  const cleanParams: Record<string, string> = {};
  if (params.q?.trim()) cleanParams.q = params.q.trim();
  if (params.name?.trim()) cleanParams.name = params.name.trim();
  if (params.venue?.trim()) cleanParams.venue = params.venue.trim();
  if (params.category && params.category !== 'All') cleanParams.category = params.category;
  if (params.startDate) cleanParams.startDate = new Date(params.startDate).toISOString();
  if (params.endDate) cleanParams.endDate = new Date(params.endDate).toISOString();
  if (params.minPrice !== undefined && params.minPrice !== '')
    cleanParams.minPrice = params.minPrice;
  if (params.maxPrice !== undefined && params.maxPrice !== '')
    cleanParams.maxPrice = params.maxPrice;
  if (params.includePast) cleanParams.includePast = 'true';

  const { data } = await apiClient.get<{ events: EventItem[] }>('/events/search', {
    params: cleanParams,
  });
  return data.events;
}

export async function getEventByIdApi(id: string): Promise<EventItem> {
  const { data } = await apiClient.get<{ event: EventItem }>(`/events/${id}`);
  return data.event;
}

export async function createEventApi(payload: EventPayload): Promise<EventItem> {
  const { data } = await apiClient.post<{ event: EventItem }>('/events', payload);
  return data.event;
}

export async function updateEventApi(
  id: string,
  payload: Partial<EventPayload>,
): Promise<EventItem> {
  const { data } = await apiClient.put<{ event: EventItem }>(`/events/${id}`, payload);
  return data.event;
}

export async function deleteEventApi(id: string): Promise<void> {
  await apiClient.delete(`/events/${id}`);
}

export async function addSeatsApi(id: string, seats: number): Promise<EventItem> {
  const { data } = await apiClient.post<{ event: EventItem }>(`/events/${id}/add-seats`, { seats });
  return data.event;
}
