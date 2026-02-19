const API_BASE = (import.meta.env.VITE_API_URL || '') + '/api'

// Configurable auth headers (set by useZafClient or dev defaults)
let _authHeaders: Record<string, string> = {}

/**
 * Configure global auth headers for API requests.
 * Called once on app init with ZAF context or dev defaults.
 */
export function configureApi(headers: Record<string, string>) {
  _authHeaders = { ..._authHeaders, ...headers }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ..._authHeaders,
      ...(options?.headers as Record<string, string> || {}),
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || 'Request failed')
  }
  return res.json()
}

export const api = {
  // Journey CRUD
  listJourneys: () =>
    request<any[]>('/journeys'),

  getJourney: (id: string) =>
    request<any>(`/journeys/${id}`),

  createJourney: (data: any) =>
    request<any>('/journeys', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  saveJourney: (id: string, data: any) =>
    request<any>(`/journeys/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteJourney: (id: string) =>
    request<{ success: boolean }>(`/journeys/${id}`, {
      method: 'DELETE',
    }),

  publishJourney: (id: string) =>
    request<any>(`/journeys/${id}/publish`, {
      method: 'POST',
    }),

  // Agent API
  listPublishedJourneys: () =>
    request<any[]>('/agent/journeys'),

  applyJourneyToTicket: (journeyId: string, ticketId: string, endUserId?: string) =>
    request<any>('/agent/apply', {
      method: 'POST',
      body: JSON.stringify({ journeyId, ticketId, endUserId }),
    }),

  getTicketInstance: (ticketId: string) =>
    request<any>(`/agent/ticket/${ticketId}`),

  activatePhase: (instanceId: string, phaseId: string) =>
    request<any>(`/agent/instance/${instanceId}/activate-phase`, {
      method: 'POST',
      body: JSON.stringify({ phaseId }),
    }),

  removeCard: (instanceId: string, cardId: string) =>
    request<any>(`/agent/instance/${instanceId}/remove-card`, {
      method: 'POST',
      body: JSON.stringify({ cardId }),
    }),

  removePhase: (instanceId: string, phaseId: string) =>
    request<any>(`/agent/instance/${instanceId}/remove-phase`, {
      method: 'POST',
      body: JSON.stringify({ phaseId }),
    }),

  addCard: (instanceId: string, phaseId: string, card: any) =>
    request<any>(`/agent/instance/${instanceId}/add-card`, {
      method: 'POST',
      body: JSON.stringify({ phaseId, card }),
    }),

  cancelInstance: (instanceId: string) =>
    request<{ success: boolean }>(`/agent/instance/${instanceId}`, {
      method: 'DELETE',
    }),

  // Portal (public)
  getPortalJourney: (journeyId: string) =>
    request<any>(`/portal/${journeyId}`),

  getPortalTicketInstance: (ticketId: string) =>
    request<any>(`/portal/ticket/${ticketId}`),

  startInstance: (journeyId: string, sessionId?: string, ticketId?: string, endUserId?: string) =>
    request<any>(`/portal/${journeyId}/start`, {
      method: 'POST',
      body: JSON.stringify({ sessionId, ticketId, endUserId }),
    }),

  getInstance: (instanceId: string) =>
    request<any>(`/portal/instance/${instanceId}`),

  completeCard: (instanceId: string, cardId: string, data?: unknown) =>
    request<any>(`/portal/instance/${instanceId}/complete-card`, {
      method: 'POST',
      body: JSON.stringify({ cardId, data }),
    }),
}
