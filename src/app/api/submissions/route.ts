import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase'
import { checkRateLimit, getClientIp, tooManyRequests } from '@/lib/rateLimit'

// ─── Validation helpers ────────────────────────────────────────────────────

const VALID_TRANSMISSIONS = ['automatic', 'manual'] as const
const VALID_FUEL_TYPES    = ['petrol', 'diesel'] as const
const VALID_CONDITIONS    = ['excellent', 'good', 'fair', 'poor'] as const
const VALID_INTENTS       = ['sell', 'trade_in', 'either'] as const
const CURRENT_YEAR        = new Date().getFullYear()

function err(msg: string, status = 400) {
  return NextResponse.json({ error: msg }, { status })
}

// ─── POST /api/submissions ─────────────────────────────────────────────────
// Public — no auth required.
// Accepts the full 4-step sell flow payload in a single JSON body.
// Returns { id } on success — frontend uses this to upload images next.
//
// The whole handler is wrapped in try/catch below. Previously, anything
// that threw rather than returning a Supabase { error } object (a thrown
// exception from createServerClient(), a network blip talking to
// Supabase, etc.) would produce Next's generic framework error response
// instead of this route's normal JSON shape. The frontend (src/app/sell/
// page.tsx) does `const data = await res.json()` unconditionally on a
// non-ok response — if that body isn't valid JSON, .json() itself throws,
// which is caught by the page's outer catch and shown as a generic
// "Network error" message. That makes a real server-side failure here
// indistinguishable from an actual network problem on the user's end.
// Wrapping in try/catch guarantees a parseable { error } body either way,
// and the console.error gives us something to actually look at the next
// time a submission fails.

export async function POST(request: NextRequest) {
  try {
    let body: Record<string, unknown>

    try {
      body = await request.json()
    } catch {
      return err('Invalid JSON body')
    }

    // ── Step 1 fields: car details ──────────────────────────────────────────

    const make = typeof body.make === 'string' ? body.make.trim() : ''
    if (!make || make.length > 100) return err('make is required (max 100 chars)')

    const model = typeof body.model === 'string' ? body.model.trim() : ''
    if (!model || model.length > 100) return err('model is required (max 100 chars)')

    const year = Number(body.year)
    if (!Number.isInteger(year) || year < 1980 || year > CURRENT_YEAR + 1) {
      return err(`year must be an integer between 1980 and ${CURRENT_YEAR + 1}`)
    }

    const mileage_km = Number(body.mileage_km)
    if (!Number.isInteger(mileage_km) || mileage_km < 0 || mileage_km > 2_000_000) {
      return err('mileage_km must be a non-negative integer (max 2,000,000)')
    }

    const transmission = body.transmission as string
    if (!VALID_TRANSMISSIONS.includes(transmission as typeof VALID_TRANSMISSIONS[number])) {
      return err(`transmission must be one of: ${VALID_TRANSMISSIONS.join(', ')}`)
    }

    const fuel_type = body.fuel_type as string
    if (!VALID_FUEL_TYPES.includes(fuel_type as typeof VALID_FUEL_TYPES[number])) {
      return err(`fuel_type must be one of: ${VALID_FUEL_TYPES.join(', ')}`)
    }

    const colour = typeof body.colour === 'string' ? body.colour.trim() : ''
    if (!colour || colour.length > 50) return err('colour is required (max 50 chars)')

    const condition = body.condition as string
    if (!VALID_CONDITIONS.includes(condition as typeof VALID_CONDITIONS[number])) {
      return err(`condition must be one of: ${VALID_CONDITIONS.join(', ')}`)
    }

    const intent = body.intent as string
    if (!VALID_INTENTS.includes(intent as typeof VALID_INTENTS[number])) {
      return err(`intent must be one of: ${VALID_INTENTS.join(', ')}`)
    }

    // ── Optional Step 1 fields ───────────────────────────────────────────────

    const known_issues =
      typeof body.known_issues === 'string' ? body.known_issues.trim().slice(0, 1000) : null

    // ── Step 4 fields: seller contact ───────────────────────────────────────

    const seller_name = typeof body.seller_name === 'string' ? body.seller_name.trim() : ''
    if (!seller_name || seller_name.length > 100) {
      return err('seller_name is required (max 100 chars)')
    }

    const seller_phone = typeof body.seller_phone === 'string' ? body.seller_phone.trim() : ''
    if (!seller_phone || seller_phone.length < 7 || seller_phone.length > 20) {
      return err('seller_phone is required (7–20 characters)')
    }

    const seller_whatsapp =
      typeof body.seller_whatsapp === 'string' && body.seller_whatsapp.trim().length >= 7
        ? body.seller_whatsapp.trim()
        : seller_phone

    const seller_city = typeof body.seller_city === 'string' ? body.seller_city.trim() : ''
    if (!seller_city || seller_city.length > 100) {
      return err('seller_city is required (max 100 chars)')
    }

    const additional_notes =
      typeof body.additional_notes === 'string'
        ? body.additional_notes.trim().slice(0, 1000)
        : null

    const price = Number(body.asking_price_usd)
    const asking_price_usd =
      body.asking_price_usd != null && Number.isFinite(price) && price > 0 && price <= 10_000_000
        ? price
        : null

    // ── Insert into Supabase ─────────────────────────────────────────────────
    //
    // This table has no SELECT policy for the anon/public role (only admins
    // and dealers can read submissions back — see RLS policies on
    // `submissions`). Postgres enforces RLS on RETURNING as an implicit
    // SELECT against the just-inserted row, so `.select('id').single()`
    // (or any `RETURNING`) here would fail with "new row violates row-level
    // security policy" even though the INSERT itself is fully permitted —
    // the insert succeeds, then the read-back of that row is what's
    // rejected, aborting the whole statement.
    //
    // Fix: generate the id ourselves and insert it explicitly, so we never
    // need Postgres to hand the row back to us.

    const id = crypto.randomUUID()

    // 3 cars per hour from one connection. Checked after validation so typos don't count.
    const limit = await checkRateLimit(getClientIp(request), { prefix: 'submit', limit: 3, windowSec: 3600 })
    if (!limit.ok) return tooManyRequests(limit.retryAfterSec)

    // Server-only client: the public no longer has insert access to this table.
    const supabase = createAdminClient()

    const { error } = await supabase
      .from('submissions')
      .insert({
        id,
        make,
        model,
        year,
        mileage_km,
        transmission,
        fuel_type,
        colour,
        condition,
        intent,
        known_issues,
        seller_name,
        seller_phone,
        seller_whatsapp,
        seller_city,
        additional_notes,
        asking_price_usd,
        status: 'pending',
      })

    if (error) {
      console.error('[POST /api/submissions] Supabase error:', {
        message: error.message,
        details: (error as { details?: string }).details,
        hint: (error as { hint?: string }).hint,
        code: (error as { code?: string }).code,
      })
      return NextResponse.json({ error: 'Failed to save submission' }, { status: 500 })
    }

    return NextResponse.json({ id }, { status: 201 })
  } catch (e) {
    // Catches anything that THROWS rather than returning a Supabase
    // { error } — e.g. a client construction failure, a network error
    // talking to Supabase, an unexpected exception anywhere above.
    console.error('[POST /api/submissions] Unhandled exception:', e)
    return NextResponse.json(
      { error: 'Something went wrong while saving your submission. Please try again.' },
      { status: 500 }
    )
  }
}
