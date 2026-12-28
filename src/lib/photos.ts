/** A listing's photo URLs: the main photo first, then the rest in order. */
export function photosOf(car: {
  primary_image_url?: string | null;
  listing_images?: { image_url: string; display_order: number }[] | null;
}): string[] {
  const rest = [...(car.listing_images ?? [])]
    .sort((a, b) => a.display_order - b.display_order)
    .map(img => img.image_url);
  const all = car.primary_image_url ? [car.primary_image_url, ...rest] : rest;
  return Array.from(new Set(all.filter(Boolean)));
}
