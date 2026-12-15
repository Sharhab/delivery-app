import AsyncStorage from "@react-native-async-storage/async-storage";

export type ServiceLocation = {
  tenantId: string;
  tenantName: string;
  slug: string;
  state: string;
};

const STORAGE_KEY = "aw_delivery_service_location_v1";
let activeLocation: ServiceLocation | null = null;

export async function getServiceLocation(): Promise<ServiceLocation | null> {
  if (activeLocation) return activeLocation;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ServiceLocation;
    if (!parsed?.tenantId || !parsed?.state) return null;
    activeLocation = parsed;
    return activeLocation;
  } catch {
    return null;
  }
}

export async function setServiceLocation(location: ServiceLocation): Promise<void> {
  activeLocation = location;
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(location));
}

export function clearServiceLocationCache() {
  activeLocation = null;
}
