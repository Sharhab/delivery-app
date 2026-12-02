const MAPBOX_TOKEN =
  process.env.EXPO_PUBLIC_MAPBOX_TOKEN!;

export interface PlaceSuggestion {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
}

export async function searchPlaces(
  text: string
): Promise<PlaceSuggestion[]> {

  if (text.trim().length < 3) {
    return [];
  }

  const url =
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
      text
    )}.json?` +
    `access_token=${MAPBOX_TOKEN}` +
    `&autocomplete=true` +
    `&limit=6` +
    `&country=ng`;

  const res = await fetch(url);

  const json = await res.json();

  return (
    json.features ?? []
  ).map((item: any) => ({
    id: item.id,
    name: item.text,
    address: item.place_name,
    longitude: item.center[0],
    latitude: item.center[1],
  }));
}