import { NextRequest, NextResponse } from 'next/server';
import { fetchWeather } from '@/lib/weather';
import { findCountry } from '@/lib/countries';

export const runtime = 'nodejs';

/**
 * GET /api/weather?country=Japan  → weather for the country capital
 * GET /api/weather?lat=..&lon=..  → raw coordinates
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  let lat = Number(sp.get('lat'));
  let lon = Number(sp.get('lon'));
  let city = sp.get('city') ?? '';

  if (!lat || !lon) {
    const country = sp.get('country');
    const c = country ? findCountry(country) : undefined;
    if (!c) return NextResponse.json({ error: 'Country not found' }, { status: 404 });
    lat = c.lat; lon = c.lon; city = city || c.city;
  }

  const weather = await fetchWeather(lat, lon);
  if (!weather) return NextResponse.json({ error: 'Weather unavailable' }, { status: 502 });
  return NextResponse.json({ city, ...weather });
}
