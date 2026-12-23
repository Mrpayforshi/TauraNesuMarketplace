import { NextRequest } from 'next/server'
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase'
import { normalizeBuyerPhone } from '@/lib/buyer-phone'
import { checkRateLimit, getClientIp, tooManyRequests } from '@/lib/rateLimit'

export async function POST(req: NextRequest) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { email, password, full_name, phone } = body as Record<string, unknown>

  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return Response.json({ error: 'Valid email is required' }, { status: 400 })
  }
  if (!password || typeof password !== 'string' || password.length < 8) {
    return Response.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
  }
  if (full_name !== undefined && (typeof full_name !== 'string' || full_name.trim().length === 0)) {
    return Response.json({ error: 'full_name must be a non-empty string' }, { status: 400 })
  }
  const buyerPhone = typeof phone === 'string' ? normalizeBuyerPhone(phone) : null
  if (!buyerPhone) {
    return Response.json({ error: 'Enter a valid phone number, e.g. 0771234567' }, { status: 400 })
  }
  // Reserved for dealer phone logins (see lib/phone-auth.ts).
  if (email.trim().toLowerCase().endsWith('.tauranesu.internal')) {
    return Response.json({ error: 'Valid email is required' }, { status: 400 })
  }

  // 5 sign-ups per hour per IP is plenty for a real person (or a shared
  // office/NAT) and stops scripted account creation.
  const limit = await checkRateLimit(getClientIp(req), {
    prefix: 'signup:ip',
    limit: 5,
    windowSec: 3600,
  })
  if (!limit.ok) return tooManyRequests(limit.retryAfterSec)

  // Buyers are signed in straight away so they can get back to the car they
  // were looking at. TauraNesu checks who they are in the WhatsApp chat, so no
  // email link is needed. The service-role client creates the account already
  // confirmed, whatever the project's email-confirmation setting is.
  const admin = createAdminClient()
  const credentials = { email: email.trim().toLowerCase(), password }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    ...credentials,
    email_confirm: true,
  })

  if (createError || !created.user) {
    if (createError && /already/i.test(createError.message)) {
      return Response.json({ error: 'An account with this email already exists' }, { status: 409 })
    }
    return Response.json({ error: createError?.message ?? 'Signup failed — please try again' }, { status: 400 })
  }

  // The id comes from the user just created, never from request input.
  const updates: Record<string, string> = { phone: buyerPhone }
  if (typeof full_name === 'string') updates.full_name = full_name.trim()
  const { error: profileError } = await admin.from('users').update(updates).eq('id', created.user.id)
  if (profileError) {
    console.error('signup: failed to save profile fields', profileError.message)
  }

  const { data } = await createServerSupabaseClient().auth.signInWithPassword(credentials)

  return Response.json(
    {
      user: { id: created.user.id, email: created.user.email },
      session: data.session
        ? {
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
            expires_at: data.session.expires_at,
          }
        : null,
      message: data.session ? 'Account created successfully' : 'Account created — please sign in',
    },
    { status: 201 }
  )
}
