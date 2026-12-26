 import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createServerClient } from '@/lib/supabase';
import Navbar from '@/components/Navbar';
import ListingGallery from './ListingGallery';
import ViewCounter from './ViewCounter';
import { getPublicContacts } from '@/lib/public-contacts';
import EnquireButton from '@/components/EnquireButton';
import StickyEnquire from '@/components/StickyEnquire';
import { siteUrl } from '@/lib/site-url';
import styles from './listing.module.css';

export const dynamic = 'force-dynamic';

interface ListingImage {
  image_url: string;
  display_order: number;
}

async function getListing(slug: string) {
  const supabase = createServerClient();
  const { data } = await supabase
    .from('listings')
    .select(`
      id, make, model, year, price_usd, mileage_km, body_type, slug,
      transmission, fuel_type, colour, description, condition, drive,
      status, created_at,
      trade_in_available, trade_in_notes, trade_in_min_year,
      trade_in_max_mileage_km, trade_in_accepted_body_types,
      listing_images ( image_url, display_order ),
      dealer_id
    `)
    .eq('slug', slug)
    .eq('status', 'active')
    .single();
  return data;
}

async function getRelated(make: string, excludeSlug: string) {
  const supabase = createServerClient();
  const { data } = await supabase
    .from('listings')
    .select('id, make, model, year, price_usd, slug, body_type, primary_image_url')
    .eq('make', make)
    .eq('status', 'active')
    .neq('slug', excludeSlug)
    .limit(4);
  return data || [];
}

// Gives the link a photo and price when it is shared, e.g. in the WhatsApp enquiry.
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { data } = await createServerClient()
    .from('listings')
    .select('make, model, year, price_usd, primary_image_url, listing_images ( image_url, display_order )')
    .eq('slug', params.slug)
    .eq('status', 'active')
    .maybeSingle();
  if (!data) return {};

  const title = `${data.make} ${data.model} ${data.year}`;
  const description = data.price_usd ? `$${data.price_usd.toLocaleString('en-US')} on TauraNesu` : 'On TauraNesu';
  const images = [...((data.listing_images ?? []) as ListingImage[])].sort((a, b) => a.display_order - b.display_order);
  const image = data.primary_image_url || images[0]?.image_url;

  return {
    title,
    description,
    openGraph: {
      title, description, type: 'website',
      url: `${siteUrl()}/listings/${params.slug}`,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function ListingDetailPage({ params }: { params: { slug: string } }) {
  const listing = await getListing(params.slug);
  if (!listing) notFound();

  const related = await getRelated(listing.make, listing.slug);
  const contact = (await getPublicContacts([listing.dealer_id]))[listing.dealer_id];

  const images: string[] = Array.isArray(listing.listing_images) && listing.listing_images.length > 0
    ? [...(listing.listing_images as ListingImage[])]
        .sort((a, b) => a.display_order - b.display_order)
        .map(img => img.image_url)
    : [];

  const listingLabel = `${listing.make} ${listing.model} ${listing.year}`;

  const specs = [
    { label: 'Year',         value: listing.year },
    { label: 'Make',         value: listing.make },
    { label: 'Model',        value: listing.model },
    { label: 'Body Type',    value: listing.body_type },
    { label: 'Mileage',      value: listing.mileage_km ? `${listing.mileage_km.toLocaleString()} km` : null },
    { label: 'Transmission', value: listing.transmission },
    { label: 'Fuel Type',    value: listing.fuel_type },
    { label: 'Colour',       value: listing.colour },
    { label: 'Condition',    value: listing.condition },
    { label: 'Drive',        value: listing.drive },
  ].filter(s => s.value);

  const tradeInDetails = [
    { label: 'Min. year accepted',    value: listing.trade_in_min_year ? String(listing.trade_in_min_year) : null },
    { label: 'Max. mileage accepted', value: listing.trade_in_max_mileage_km ? `${listing.trade_in_max_mileage_km.toLocaleString()} km` : null },
    { label: 'Body types accepted',   value: Array.isArray(listing.trade_in_accepted_body_types) && listing.trade_in_accepted_body_types.length > 0 ? listing.trade_in_accepted_body_types.join(', ') : null },
  ].filter(d => d.value);

  return (
    <>
      <Navbar />
      <ViewCounter slug={params.slug} />
      <main className={styles.root}>
        <div className={styles.container}>

          {/* Breadcrumb */}
          <nav className={styles.breadcrumb}>
            <Link href="/" className={styles.breadLink}>Home</Link>
            <span className={styles.breadSep}>›</span>
            <Link href="/listings" className={styles.breadLink}>Browse Cars</Link>
            <span className={styles.breadSep}>›</span>
            <span className={styles.breadCurrent}>{listingLabel}</span>
          </nav>

          <div className={styles.layout}>

            {/* ── LEFT: Images + Specs ── */}
            <div className={styles.leftCol}>

              {/* Image gallery */}
              <div className={styles.gallery}>
                <ListingGallery
                  images={images}
                  listingLabel={listingLabel}
                  bodyType={listing.body_type}
                  priceUsd={listing.price_usd}
                  year={listing.year}
                  mileageKm={listing.mileage_km}
                  fuelType={listing.fuel_type}
                />

              </div>

              {/* Specs table */}
              <div className={styles.specsCard}>
                <h2 className={styles.specsTitle}>Specifications</h2>
                <div className={styles.specsGrid}>
                  {specs.map(s => (
                    <div key={s.label} className={styles.specRow}>
                      <span className={styles.specLabel}>{s.label}</span>
                      <span className={styles.specValue}>{String(s.value)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Description */}
              {listing.description && (
                <div className={styles.descCard}>
                  <h2 className={styles.specsTitle}>Description</h2>
                  <p className={styles.descText}>{listing.description}</p>
                </div>
              )}
            </div>

            {/* ── RIGHT: Price + Dealer ── */}
            <div className={styles.rightCol}>
              <div className={styles.priceCard}>
                <p className={styles.listingTitle}>{listing.make} {listing.model}</p>
                <p className={styles.listingYear}>{listing.year}{listing.mileage_km ? ` · ${listing.mileage_km.toLocaleString()} km` : ''}</p>
                <p className={styles.price}>${listing.price_usd?.toLocaleString()}</p>
                <p className={styles.priceNote}>USD · Price as listed</p>

                {listing.trade_in_available && (
                  <div className={styles.tradeBadge}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4"/>
                    </svg>
                    Trade-in accepted
                  </div>
                )}

                {/* CTA buttons */}
                <div className={styles.ctaStack}>
                  <EnquireButton listingId={listing.id} slug={params.slug} className={styles.waBtnPrimary} />
                </div>

                {contact?.city && (
                  <p className={styles.dealerLocation}>Located in {contact.city}</p>
                )}

                {/* Safety note */}
                <div className={styles.safetyNote}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                  <span>Always inspect the vehicle in person before purchasing.</span>
                </div>
              </div>

              {/* Trade-in details */}
              {listing.trade_in_available && (tradeInDetails.length > 0 || listing.trade_in_notes) && (
                <div className={styles.tradeInCard}>
                  <h2 className={styles.specsTitle}>Trade-In Accepted</h2>
                  {tradeInDetails.length > 0 && (
                    <div className={styles.specsGrid}>
                      {tradeInDetails.map(d => (
                        <div key={d.label} className={styles.specRow}>
                          <span className={styles.specLabel}>{d.label}</span>
                          <span className={styles.specValue}>{d.value}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {listing.trade_in_notes && (
                    <p className={styles.tradeInNotes}>{listing.trade_in_notes}</p>
                  )}
                </div>
              )}

              {/* Favourite / share */}
              <div className={styles.actionRow}>
                <Link href="/listings" className={styles.backLink}>← Back to listings</Link>
              </div>
            </div>
          </div>

          {/* ── RELATED LISTINGS ── */}
          {related.length > 0 && (
            <section className={styles.related}>
              <h2 className={styles.relatedTitle}>More {listing.make} listings</h2>
              <div className={styles.relatedGrid}>
                {related.map((r: any) => {
                  const img = r.primary_image_url || null;
                  return (
                    <Link key={r.id} href={`/listings/${r.slug}`} className={styles.relatedCard}>
                      <div className={styles.relatedImgWrap}>
                        {img ? (
                          <img src={img} alt={`${r.make} ${r.model}`} className={styles.relatedImg} />
                        ) : (
                          <div className={styles.relatedImgPlaceholder} />
                        )}
                      </div>
                      <div className={styles.relatedBody}>
                        <p className={styles.relatedName}>{r.make} {r.model} {r.year}</p>
                        <p className={styles.relatedPrice}>${r.price_usd?.toLocaleString()}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </main>
      <StickyEnquire
        listingId={listing.id}
        slug={params.slug}
        price={`$${listing.price_usd?.toLocaleString()}`}
      />
    </>
  );
}
