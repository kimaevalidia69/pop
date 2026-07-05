import { supabase, type City, type Trip, type TripInput, type TripUpdate, type Route } from './supabase';
import { getIdentityKey, resolveIdentity } from './identity';

export async function fetchCities(): Promise<City[]> {
  const { data, error } = await supabase
    .from('cities')
    .select('*')
    .order('is_default', { ascending: false })
    .order('name', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

function isMissingExpiresAt(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === '42703' || /expires_at/.test(error.message ?? '');
}

function isUndefinedColumn(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === '42703';
}

function nowDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowTimeStr(): string {
  return new Date().toTimeString().slice(0, 5);
}

// Проверяет, прошло ли время отправления конкретной поездки
function isTripDatetimePast(trip: { trip_date: string; trip_time: string }): boolean {
  const today = nowDateStr();
  const now = nowTimeStr();
  if (trip.trip_date < today) return true;
  if (trip.trip_date === today && trip.trip_time < now) return true;
  return false;
}

// Удаляет из БД поездки с прошедшей датой (fire-and-forget)
function triggerCleanup(): void {
  const today = nowDateStr();
  void (async () => {
    try {
      await supabase.from('trips').delete().lt('trip_date', today);
    } catch {
      // ignore
    }
  })();
}

export async function fetchTrips(): Promise<Trip[]> {
  triggerCleanup();

  const today = nowDateStr();
  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .gte('trip_date', today)
    .order('created_at', { ascending: false });

  if (!error) return (data ?? []).filter((t) => !isTripDatetimePast(t));

  // Фолбэк для старой схемы
  if (isMissingExpiresAt(error)) {
    const { data: all, error: fallbackError } = await supabase
      .from('trips')
      .select('*')
      .order('created_at', { ascending: false });

    if (fallbackError) throw fallbackError;
    return (all ?? []).filter((t) => !isTripDatetimePast(t));
  }

  throw error;
}

export async function fetchTrip(id: string): Promise<Trip | null> {
  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function createTrip(input: TripInput): Promise<Trip> {
  const expires_at = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  let author_vk_id: string | null = getIdentityKey() || null;
  if (!author_vk_id) {
    try {
      const identity = await resolveIdentity();
      author_vk_id = identity.key;
    } catch {
      // ignore
    }
  }

  const { data, error } = await supabase
    .from('trips')
    .insert({ ...input, expires_at, author_vk_id })
    .select()
    .single();

  if (!error) return data;

  if (isUndefinedColumn(error)) {
    const { data: fallbackData, error: fallbackError } = await supabase
      .from('trips')
      .insert(input)
      .select()
      .single();

    if (fallbackError) throw fallbackError;
    return fallbackData;
  }

  throw error;
}

export async function updateTrip(id: string, patch: TripUpdate): Promise<Trip> {
  const { data, error } = await supabase
    .from('trips')
    .update(patch)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteTrip(id: string): Promise<void> {
  const { error } = await supabase.from('trips').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchRegions(): Promise<string[]> {
  const { data, error } = await supabase
    .from('regions')
    .select('name')
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data ?? []).map((r) => r.name);
}

export async function createRegion(name: string): Promise<string> {
  const trimmed = name.trim();
  const { data: existing } = await supabase
    .from('regions')
    .select('name')
    .eq('name', trimmed)
    .maybeSingle();

  if (existing) return existing.name;

  const { data, error } = await supabase
    .from('regions')
    .insert({ name: trimmed })
    .select('name')
    .single();

  if (error) throw error;
  return data.name;
}

export async function ensureCity(name: string, region?: string): Promise<City> {
  const trimmed = name.trim();
  const { data: existing } = await supabase
    .from('cities')
    .select('*')
    .eq('name', trimmed)
    .maybeSingle();

  if (existing) return existing;

  const { data, error } = await supabase
    .from('cities')
    .insert({ name: trimmed, region: region ?? null, is_default: false })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function fetchRoutesByRegion(region: string): Promise<Route[]> {
  const today = nowDateStr();
  const { data, error } = await supabase
    .from('trips')
    .select('from_city, to_city, trip_date, trip_time')
    .gte('trip_date', today);

  if (error) {
    if (isMissingExpiresAt(error)) {
      const { data: all } = await supabase
        .from('trips')
        .select('from_city, to_city, trip_date, trip_time');
      if (!all) return [];
      return aggregateRoutes(all.filter((t) => !isTripDatetimePast(t)), region);
    }
    throw error;
  }

  if (!data) return [];
  return aggregateRoutes(data.filter((t) => !isTripDatetimePast(t)), region);
}

async function aggregateRoutes(
  trips: { from_city: string; to_city: string }[],
  region: string
): Promise<Route[]> {
  const { data: cities } = await supabase
    .from('cities')
    .select('name')
    .eq('region', region);

  const regionCities = new Set(cities?.map(c => c.name) || []);
  const routeMap = new Map<string, { from: string; to: string; count: number }>();

  for (const trip of trips) {
    if (!regionCities.has(trip.from_city) && !regionCities.has(trip.to_city)) continue;
    const key = `${trip.from_city}|${trip.to_city}`;
    const existing = routeMap.get(key);
    if (existing) {
      existing.count++;
    } else {
      routeMap.set(key, { from: trip.from_city, to: trip.to_city, count: 1 });
    }
  }

  return Array.from(routeMap.values())
    .sort((a, b) => b.count - a.count)
    .map((r, i) => ({
      id: `route-${i}`,
      from_city: r.from,
      to_city: r.to,
      region,
      trips_count: r.count,
      created_at: new Date().toISOString(),
    }));
}

export async function fetchTripsByRoute(
  fromCity: string,
  toCity: string
): Promise<Trip[]> {
  const today = nowDateStr();
  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .eq('from_city', fromCity)
    .eq('to_city', toCity)
    .gte('trip_date', today)
    .order('trip_date', { ascending: true })
    .order('trip_time', { ascending: true });

  if (error) {
    if (isMissingExpiresAt(error)) {
      const { data: all } = await supabase
        .from('trips')
        .select('*')
        .eq('from_city', fromCity)
        .eq('to_city', toCity)
        .order('trip_date', { ascending: true });
      return (all ?? []).filter((t) => !isTripDatetimePast(t));
    }
    throw error;
  }

  return (data ?? []).filter((t) => !isTripDatetimePast(t));
}

export async function deleteRegion(name: string): Promise<void> {
  const { error } = await supabase.from('regions').delete().eq('name', name);
  if (error) throw error;
}

export async function updateRegion(oldName: string, newName: string): Promise<string> {
  const trimmed = newName.trim();
  const { data, error } = await supabase
    .from('regions')
    .update({ name: trimmed })
    .eq('name', oldName)
    .select('name')
    .single();
  if (error) throw error;
  return data.name;
}

export async function fetchAllTrips(): Promise<Trip[]> {
  const { data, error } = await supabase
    .from('trips')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}
