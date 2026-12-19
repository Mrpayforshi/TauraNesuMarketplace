import { createServerClient } from '@/lib/supabase';

/**
 * Catalogue data for the homepage compare and manufacturer sections.
 *
 * - car_model_specs (typical specs per catalogue model) is keyed to car_models.
 * - Listings store make/model as free text, so they are matched to catalogue
 *   models by a normalised name (lower-case, letters and digits only). A listing
 *   model such as "Discovery 5" matches the catalogue model "Discovery"; when
 *   several catalogue names fit, the longest one wins ("Land Cruiser Prado"
 *   beats "Land Cruiser").
 */

export interface ModelSpecs {
  seats: number | null;
  doors: number | null;
  bootLitres: number | null;
  fuelKml: number | null;
  engineCc: number | null;
  drivetrain: string | null;
  towingKg: number | null;
}

export interface ModelStock {
  count: number;
  fromPrice: number;
  imageUrl: string | null;
}

export interface CompareModel {
  id: string;
  make: string;
  name: string;
  specs: ModelSpecs;
  stock: ModelStock | null;
}

export interface MakeTile {
  name: string;
  count: number;
}

export interface CompareData {
  models: CompareModel[];
  makes: MakeTile[];
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const num = (v: unknown): number | null => {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const one = <T,>(v: T | T[] | null | undefined): T | null =>
  Array.isArray(v) ? v[0] ?? null : v ?? null;

export async function getCompareData(): Promise<CompareData> {
  try {
    const supabase = createServerClient();

    const [specRes, listRes, makeRes] = await Promise.all([
      supabase
        .from('car_model_specs')
        .select(
          'seats, doors, boot_litres, fuel_economy_kml, engine_cc, drivetrain, towing_kg, car_models(id, name, car_makes(name))',
        ),
      supabase
        .from('listings')
        .select('make, model, price_usd, primary_image_url')
        .eq('status', 'active')
        .order('price_usd', { ascending: true })
        .limit(1000),
      supabase.from('car_makes').select('name'),
    ]);

    if (specRes.error) console.error('getCompareData specs error:', specRes.error.message);
    if (listRes.error) console.error('getCompareData listings error:', listRes.error.message);
    if (makeRes.error) console.error('getCompareData makes error:', makeRes.error.message);

    // ── models with specs ──
    const models: CompareModel[] = [];
    for (const row of (specRes.data || []) as any[]) {
      const model = one<any>(row.car_models);
      const make = model ? one<any>(model.car_makes) : null;
      if (!model || !make) continue;
      models.push({
        id: model.id,
        make: make.name,
        name: model.name,
        specs: {
          seats: num(row.seats),
          doors: num(row.doors),
          bootLitres: num(row.boot_litres),
          fuelKml: num(row.fuel_economy_kml),
          engineCc: num(row.engine_cc),
          drivetrain: row.drivetrain ?? null,
          towingKg: num(row.towing_kg),
        },
        stock: null,
      });
    }
    models.sort((a, b) => a.make.localeCompare(b.make) || a.name.localeCompare(b.name));

    // ── match active listings to models, and count listings per make ──
    const listings = (listRes.data || []) as any[];
    const makeCounts = new Map<string, MakeTile>();

    for (const l of listings) {
      if (!l.make) continue;
      const key = norm(l.make);
      const tile = makeCounts.get(key);
      if (tile) tile.count += 1;
      else makeCounts.set(key, { name: String(l.make).trim(), count: 1 });

      const listingModel = norm(l.model || '');
      if (!listingModel) continue;

      let best: CompareModel | null = null;
      let bestLen = 0;
      for (const m of models) {
        if (norm(m.make) !== key) continue;
        const aliases = [norm(m.name)];
        // "Range Rover Velar" is often listed as just "Velar"
        if (/^range rover /i.test(m.name)) aliases.push(norm(m.name.replace(/^range rover /i, '')));
        for (const alias of aliases) {
          if (alias && listingModel.startsWith(alias) && alias.length > bestLen) {
            best = m;
            bestLen = alias.length;
          }
        }
      }
      if (!best) continue;

      const price = num(l.price_usd);
      if (!best.stock) {
        // listings arrive cheapest first, so the first match is the cheapest
        best.stock = {
          count: 1,
          fromPrice: price ?? 0,
          imageUrl: l.primary_image_url || null,
        };
      } else {
        best.stock.count += 1;
        if (!best.stock.imageUrl && l.primary_image_url) best.stock.imageUrl = l.primary_image_url;
      }
    }

    // ── manufacturer tiles: every catalogue make, plus any make that has stock ──
    for (const m of (makeRes.data || []) as any[]) {
      const key = norm(m.name);
      if (!makeCounts.has(key)) makeCounts.set(key, { name: m.name, count: 0 });
    }
    const makes = Array.from(makeCounts.values()).sort((a, b) => a.name.localeCompare(b.name));

    return { models, makes };
  } catch (err) {
    console.error('getCompareData failed:', err);
    return { models: [], makes: [] };
  }
}
