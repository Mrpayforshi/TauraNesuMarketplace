import { NextRequest, NextResponse } from 'next/server';
import { getDealerFromRequest } from '@/lib/dealer-auth';
import { createServerSupabaseClient, createAdminClient } from '@/lib/supabase';

/**
 * GET handler: Fetch dealer analytics
 * 
 * Query params:
 * - days: 30 | 60 | 90 (default: 30)
 * 
 * Response:
 * {
 *   "period_days": 30,
 *   "active_listings": 5,
 *   "listings": [
 *     { id, make, model, year, price_usd, status, view_count, created_at, primary_image_url },
 *     ...
 *   ],
 *   "leads_received": 12,
 *   "pipeline": {
 *     "accepted": 8,
 *     "passed": 4
 *   }
 * }
 */
export async function GET(request: NextRequest) {
  try {
    // Step 1: Authenticate dealer
    const dealer = await getDealerFromRequest(request);
    if (!dealer) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Step 2: Parse and validate query parameters
    const { searchParams } = new URL(request.url);
    const daysParam = searchParams.get('days') || '30';
    const validDays = ['30', '60', '90'];
    const days = validDays.includes(daysParam) ? parseInt(daysParam, 10) : 30;

    // Calculate start_date as now() - days
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const startDateISO = startDate.toISOString();

    // Pass the Bearer token explicitly. Without it the client is anonymous and RLS
    // ("Dealers read own listings") hides everything except status = 'active'.
    const authHeader = request.headers.get('authorization') ?? request.headers.get('Authorization');
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const supabase = createServerSupabaseClient(token);

    // Step 3a: Get active listing count
    const { count: activeListingCount, error: activeListingsError } = await supabase
      .from('listings')
      .select('*', { count: 'exact', head: true })
      .eq('dealer_id', dealer.id)
      .eq('status', 'active');

    if (activeListingsError) {
      console.error('Error fetching active listings count:', activeListingsError);
      return NextResponse.json(
        { error: 'Failed to fetch active listings' },
        { status: 500 }
      );
    }

    // Step 3b: Get listings performance (exclude soft-deleted listings)
    const { data: listings, error: listingsError } = await supabase
      .from('listings')
      .select(
        'id, slug, make, model, year, price_usd, mileage_km, body_type, transmission, fuel_type, colour, condition, status, created_at, primary_image_url'
      )
      .eq('dealer_id', dealer.id)
      .not('status', 'in', '(deleted,archived)')
      .order('created_at', { ascending: false });

    if (listingsError) {
      console.error('Error fetching listings:', listingsError);
      return NextResponse.json(
        { error: 'Failed to fetch listings' },
        { status: 500 }
      );
    }

    // Views in the period. listing_views has no policies, so read it with the
    // service role, limited to the ids this dealer's own query returned above.
    const views: Record<string, number> = {};
    const ids = (listings || []).map((l) => l.id);
    if (ids.length > 0) {
      const { data: rows, error: viewsError } = await createAdminClient()
        .from('listing_views')
        .select('listing_id, views')
        .in('listing_id', ids)
        .gte('day', startDateISO.slice(0, 10));
      if (viewsError) console.error('Error fetching views:', viewsError);
      for (const r of rows || []) views[r.listing_id] = (views[r.listing_id] || 0) + r.views;
    }
    const listingsWithViews = (listings || []).map((listing) => ({
      ...listing,
      view_count: views[listing.id] || 0,
    }));

    // Step 3c: Get leads received count (within the period)
    const { count: leadsReceivedCount, error: leadsError } = await supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .eq('dealer_id', dealer.id)
      .gte('created_at', startDateISO);

    if (leadsError) {
      console.error('Error fetching leads count:', leadsError);
      return NextResponse.json(
        { error: 'Failed to fetch leads' },
        { status: 500 }
      );
    }

    // Step 3d: Get pipeline stats (count of leads by action)
    const { data: pipelineData, error: pipelineError } = await supabase
      .from('leads')
      .select('action')
      .eq('dealer_id', dealer.id);

    if (pipelineError) {
      console.error('Error fetching pipeline data:', pipelineError);
      return NextResponse.json(
        { error: 'Failed to fetch pipeline data' },
        { status: 500 }
      );
    }

    // Count accepted and passed
    let acceptedCount = 0;
    let passedCount = 0;

    (pipelineData || []).forEach((lead) => {
      if (lead.action === 'accepted') {
        acceptedCount++;
      } else if (lead.action === 'passed') {
        passedCount++;
      }
    });

    // Step 4: Return response
    return NextResponse.json(
      {
        period_days: days,
        active_listings: activeListingCount || 0,
        listings: listingsWithViews,
        leads_received: leadsReceivedCount || 0,
        pipeline: {
          accepted: acceptedCount,
          passed: passedCount,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('GET /dealer/analytics error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
