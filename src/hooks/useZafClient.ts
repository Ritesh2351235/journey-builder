import { useState, useEffect, useCallback, useRef } from 'react'

/**
 * ZAF (Zendesk App Framework) Client Hook
 *
 * Initializes the ZAF SDK client for use inside Zendesk iframes.
 * Provides access to Zendesk context (ticket, user, installation)
 * and authenticated API requests.
 *
 * The ZAF SDK is loaded via CDN script tag in the HTML entry points.
 * It exposes `window.ZAFClient` which is initialized with `ZAFClient.init()`.
 */

// ZAF Client type (simplified - full types available from @zendesk/zaf-sdk)
interface ZafClient {
  get: (paths: string | string[]) => Promise<Record<string, any>>
  set: (key: string, value: any) => Promise<void>
  request: (options: string | { url: string; type?: string; data?: any; contentType?: string }) => Promise<any>
  invoke: (name: string, ...args: any[]) => Promise<any>
  on: (event: string, callback: (...args: any[]) => void) => void
  off: (event: string, callback: (...args: any[]) => void) => void
  context: () => Promise<Record<string, any>>
  metadata: () => Promise<Record<string, any>>
}

declare global {
  interface Window {
    ZAFClient?: {
      init: () => ZafClient
    }
  }
}

export interface ZafContextData {
  ticketId?: string
  ticketSubject?: string
  requesterId?: string
  requesterName?: string
  requesterEmail?: string
  currentUserId?: string
  currentUserName?: string
  currentUserEmail?: string
  currentUserRole?: string
  subdomain?: string
  installationId?: string
  locale?: string
}

interface UseZafClientResult {
  client: ZafClient | null
  context: ZafContextData
  isInZendesk: boolean
  isLoading: boolean
  error: string | null
  /** Make an authenticated request to our journeys API */
  apiRequest: <T = any>(path: string, options?: RequestInit) => Promise<T>
  /** Make a request to the Zendesk API via ZAF proxy */
  zendeskRequest: <T = any>(url: string, options?: { method?: string; data?: any }) => Promise<T>
}

/**
 * Hook to initialize and use the ZAF client.
 *
 * @param location - The Zendesk location ('nav_bar', 'ticket_sidebar', etc.)
 */
export function useZafClient(location?: 'nav_bar' | 'ticket_sidebar' | 'background'): UseZafClientResult {
  const [client, setClient] = useState<ZafClient | null>(null)
  const [context, setContext] = useState<ZafContextData>({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const initRef = useRef(false)

  const isInZendesk = typeof window !== 'undefined' && !!window.ZAFClient

  useEffect(() => {
    if (initRef.current) return
    initRef.current = true

    if (!window.ZAFClient) {
      // Not in Zendesk - running standalone (dev mode)
      setIsLoading(false)
      setContext({
        currentUserId: 'dev-user',
        currentUserName: 'Dev User',
        currentUserEmail: 'dev@example.com',
        currentUserRole: 'admin',
        subdomain: 'dev',
        installationId: '1',
        locale: 'en',
      })
      return
    }

    try {
      const zafClient = window.ZAFClient.init()
      setClient(zafClient)

      // Fetch context based on location
      const paths: string[] = [
        'currentUser.id',
        'currentUser.name',
        'currentUser.email',
        'currentUser.role',
        'currentUser.locale',
      ]

      if (location === 'ticket_sidebar') {
        paths.push('ticket.id', 'ticket.subject', 'ticket.requester.id', 'ticket.requester.name', 'ticket.requester.email')
      }

      zafClient.get(paths).then((data) => {
        const ctx: ZafContextData = {
          currentUserId: data['currentUser.id']?.toString(),
          currentUserName: data['currentUser.name'],
          currentUserEmail: data['currentUser.email'],
          currentUserRole: data['currentUser.role'],
          locale: data['currentUser.locale'],
        }

        if (location === 'ticket_sidebar') {
          ctx.ticketId = data['ticket.id']?.toString()
          ctx.ticketSubject = data['ticket.subject']
          ctx.requesterId = data['ticket.requester.id']?.toString()
          ctx.requesterName = data['ticket.requester.name']
          ctx.requesterEmail = data['ticket.requester.email']
        }

        // Get installation context
        zafClient.context().then((ctxData) => {
          ctx.subdomain = ctxData.account?.subdomain
          ctx.installationId = ctxData.installationId?.toString()
          setContext(ctx)
          setIsLoading(false)
        })
      }).catch((err) => {
        console.error('Failed to get ZAF context:', err)
        setError('Failed to initialize Zendesk context')
        setIsLoading(false)
      })
    } catch (err) {
      console.error('Failed to initialize ZAF client:', err)
      setError('Failed to initialize Zendesk App Framework')
      setIsLoading(false)
    }
  }, [location])

  /**
   * Make an authenticated request to our journeys API.
   * In Zendesk, includes the ZAF context. In dev, uses default headers.
   */
  const apiRequest = useCallback(async <T = any>(path: string, options: RequestInit = {}): Promise<T> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {}),
    }

    // In dev mode, pass installation ID via header
    if (!isInZendesk && context.installationId) {
      headers['X-Installation-Id'] = context.installationId
    }

    const baseUrl = isInZendesk ? '' : '/api'
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }))
      throw new Error(err.error || `API request failed: ${res.status}`)
    }

    return res.json()
  }, [isInZendesk, context.installationId])

  /**
   * Make a request to the Zendesk API via ZAF proxy.
   * Only works when running inside Zendesk.
   */
  const zendeskRequest = useCallback(async <T = any>(url: string, options?: { method?: string; data?: any }): Promise<T> => {
    if (!client) {
      throw new Error('ZAF client not initialized - not running in Zendesk')
    }

    const response = await client.request({
      url,
      type: options?.method || 'GET',
      data: options?.data ? JSON.stringify(options.data) : undefined,
      contentType: 'application/json',
    })

    return response as T
  }, [client])

  return {
    client,
    context,
    isInZendesk,
    isLoading,
    error,
    apiRequest,
    zendeskRequest,
  }
}
