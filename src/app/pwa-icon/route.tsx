import { ImageResponse } from 'next/og';

export const runtime = 'edge';

const ALLOWED = [64, 180, 192, 512];

/**
 * Generates the app icon on the fly: a yellow "T" on navy.
 * Drawn from plain shapes (no font) so it always renders bold.
 * Usage: /pwa-icon?size=192
 */
export async function GET(req: Request) {
  const raw = parseInt(new URL(req.url).searchParams.get('size') || '192', 10);
  const size = ALLOWED.includes(raw) ? raw : 192;

  const barW = size * 0.44;
  const barH = size * 0.12;
  const stemW = size * 0.14;
  const stemH = size * 0.34;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0F172A',
        }}
      >
        <div style={{ width: barW, height: barH, background: '#FFCE1B', borderRadius: barH * 0.3 }} />
        <div style={{ width: stemW, height: stemH, background: '#FFCE1B', borderRadius: stemW * 0.2, marginTop: -1 }} />
      </div>
    ),
    {
      width: size,
      height: size,
      headers: { 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' },
    },
  );
}
