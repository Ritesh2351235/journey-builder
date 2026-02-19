import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

/**
 * ZAF (Zendesk App Framework) JWT Authentication Middleware
 *
 * When a Zendesk app iframe loads, it sends a JWT token as a query parameter.
 * This middleware verifies the token using the app's public key and extracts
 * the installation context (installation_id, subdomain, user info).
 *
 * JWT Claims from Zendesk:
 * - iss: "ZAF:{appGuid}"
 * - sub: "{userId}"
 * - aud: "{appId}"
 * - exp: expiration timestamp
 * - iat: issued at timestamp
 * - jti: unique token ID
 * - name: user's name
 * - email: user's email
 * - external_id: external user ID
 * - locale: user's locale
 * - role: user's role (admin, agent, end-user)
 * - zendesk: { subdomain, installation_id, app_id, ... }
 */

export interface ZafContext {
  installationId: bigint
  subdomain: string
  userId: string
  userName: string
  userEmail: string
  userRole: string
  locale: string
  appId: string
}

declare global {
  namespace Express {
    interface Request {
      zafContext?: ZafContext
      installationId?: bigint
    }
  }
}

/**
 * Middleware that verifies ZAF JWT tokens.
 * In development mode (no public key), it uses a fallback context.
 */
export function zafAuth(req: Request, res: Response, next: NextFunction): void {
  const publicKey = process.env.JOURNEYS_PUBLIC_KEY

  // Development mode: no public key configured, use fallback
  if (!publicKey) {
    const devInstallationId = req.headers['x-installation-id']
      ? BigInt(req.headers['x-installation-id'] as string)
      : BigInt(1)

    req.zafContext = {
      installationId: devInstallationId,
      subdomain: 'dev',
      userId: 'dev-user',
      userName: 'Dev User',
      userEmail: 'dev@example.com',
      userRole: 'admin',
      locale: 'en',
      appId: 'dev',
    }
    req.installationId = devInstallationId
    next()
    return
  }

  // Extract token from query param, header, or body
  const token = (req.query.token as string)
    || (req.headers.authorization?.replace('Bearer ', ''))
    || req.body?._zafToken

  if (!token) {
    res.status(401).json({ error: 'Missing ZAF token' })
    return
  }

  try {
    const decoded = jwt.verify(token, publicKey, {
      algorithms: ['RS256'],
    }) as any

    const zendesk = decoded.zendesk || {}

    req.zafContext = {
      installationId: BigInt(zendesk.installation_id || 1),
      subdomain: zendesk.subdomain || '',
      userId: decoded.sub || '',
      userName: decoded.name || '',
      userEmail: decoded.email || '',
      userRole: decoded.role || 'agent',
      locale: decoded.locale || 'en',
      appId: zendesk.app_id || '',
    }
    req.installationId = req.zafContext.installationId

    next()
  } catch (err) {
    console.error('ZAF JWT verification failed:', err)
    res.status(401).json({ error: 'Invalid or expired ZAF token' })
    return
  }
}

/**
 * Optional auth middleware - doesn't reject if no token, just sets context if available.
 * Useful for portal endpoints that can be accessed with or without auth.
 */
export function optionalZafAuth(req: Request, _res: Response, next: NextFunction): void {
  const publicKey = process.env.JOURNEYS_PUBLIC_KEY

  if (!publicKey) {
    req.installationId = req.headers['x-installation-id']
      ? BigInt(req.headers['x-installation-id'] as string)
      : BigInt(1)
    next()
    return
  }

  const token = (req.query.token as string)
    || (req.headers.authorization?.replace('Bearer ', ''))

  if (!token) {
    next()
    return
  }

  try {
    const decoded = jwt.verify(token, publicKey, { algorithms: ['RS256'] }) as any
    const zendesk = decoded.zendesk || {}
    req.installationId = BigInt(zendesk.installation_id || 1)
    req.zafContext = {
      installationId: req.installationId,
      subdomain: zendesk.subdomain || '',
      userId: decoded.sub || '',
      userName: decoded.name || '',
      userEmail: decoded.email || '',
      userRole: decoded.role || 'agent',
      locale: decoded.locale || 'en',
      appId: zendesk.app_id || '',
    }
  } catch {
    // Token invalid, continue without context
  }

  next()
}
