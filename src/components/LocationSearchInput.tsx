import React, { useRef, useState } from "react";
import {
  View, Text, TextInput, ActivityIndicator, StyleSheet, TouchableOpacity,
} from "react-native";
import axios from "axios";
import { isMapboxFeatureInState } from "../utils/serviceArea";
import { getServiceLocation } from "../store/serviceLocation";

type LatLng = { latitude: number; longitude: number };
type Props = {
  label: string;
  placeholder: string;
  icon: string;
  value: string;
  onChangeAddress: (address: string) => void;
  onSelectLocation: (location: LatLng, address: string) => void;
  onServiceAreaFail?: () => void;
  disabled?: boolean;
};
type Suggestion = { id: string; place_name: string; center: [number, number]; context?: Array<{ id?: string; text?: string }> };

export default function LocationSearchInput({
  label, placeholder, icon, value, onChangeAddress, onSelectLocation,
  onServiceAreaFail, disabled,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Suggestion[]>([]);
  const [searchError, setSearchError] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestId = useRef(0);

  async function searchLocation(text: string) {
    onChangeAddress(text);
    setSearchError("");
    setResults([]);
    if (timer.current) clearTimeout(timer.current);
    const currentRequest = ++requestId.current;

    if (text.trim().length < 3) {
      setLoading(false);
      return;
    }

    // Show the loading state during the debounce period too, so the empty
    // state is never displayed before the Mapbox request has even started.
    setLoading(true);
    timer.current = setTimeout(async () => {
      try {
        const token = process.env.EXPO_PUBLIC_MAPBOX_TOKEN;
        if (!token) throw new Error("Mapbox search is not configured in this app build.");

        const serviceLocation = await getServiceLocation();
        if (!serviceLocation?.state) throw new Error("Select a service location before searching.");
        const state = serviceLocation.state;

        const request = (query: string) => axios.get(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json`,
          { params: {
            access_token: token,
            country: "ng",
            language: "en",
            autocomplete: true,
            limit: 10,
            types: "address,poi,place,locality,neighborhood",
          }, timeout: 12000 }
        );

        // First try a state-qualified search. If Mapbox cannot resolve a
        // street/landmark with that wording, retry the user's text nationally
        // and keep only results belonging to the selected service state.
        let response = await request(`${text.trim()}, ${state}, Nigeria`);
        let features: Suggestion[] = (response.data?.features || []).filter(
          (item: Suggestion) => isMapboxFeatureInState(item, state)
        );

        if (features.length === 0) {
          response = await request(`${text.trim()}, Nigeria`);
          features = (response.data?.features || []).filter(
            (item: Suggestion) => isMapboxFeatureInState(item, state)
          );
        }

        if (currentRequest === requestId.current) setResults(features);
      } catch (error: any) {
        console.log("Mapbox search error:", error?.response?.status, error?.response?.data || error?.message || error);
        if (currentRequest === requestId.current) {
          setResults([]);
          setSearchError(
            error?.response?.status === 401 || error?.response?.status === 403
              ? "Address search is temporarily unavailable. Please check the Mapbox token configuration."
              : error?.message === "Network Error" || error?.code === "ECONNABORTED"
                ? "Could not reach address search. Check your connection and try again."
                : "Unable to search addresses right now. Please try again."
          );
        }
      } finally {
        if (currentRequest === requestId.current) setLoading(false);
      }
    }, 350);
  }

  async function selectPlace(item: Suggestion) {
    const serviceLocation = await getServiceLocation();
    if (!serviceLocation || !isMapboxFeatureInState(item, serviceLocation.state)) {
      onServiceAreaFail?.();
      setResults([]);
      return;
    }
    onChangeAddress(item.place_name);
    onSelectLocation(
      { latitude: item.center[1], longitude: item.center[0] },
      item.place_name
    );
    setResults([]);
    setSearchError("");
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{icon} {label}</Text>
      <View style={styles.inputWrapper}>
        <View style={styles.iconBox}><Text style={styles.icon}>{icon}</Text></View>
        <TextInput
          value={value}
          placeholder={placeholder}
          placeholderTextColor="#94a3b8"
          editable={!disabled}
          onChangeText={searchLocation}
          style={styles.input}
          autoCorrect={false}
          autoCapitalize="words"
          returnKeyType="search"
        />
        {loading && <ActivityIndicator size="small" color="#2563eb" style={styles.loader} />}
      </View>

      {results.length > 0 && (
        <View style={styles.results}>
          {results.map((item, index) => (
            <TouchableOpacity
              key={item.id || `${item.place_name}-${index}`}
              activeOpacity={0.7}
              onPress={() => selectPlace(item)}
              style={[styles.row, index === results.length - 1 && { borderBottomWidth: 0 }]}
            >
              <View style={styles.rowIcon}><Text style={styles.pin}>📍</Text></View>
              <View style={styles.rowBody}>
                <Text style={styles.description} numberOfLines={2}>{item.place_name}</Text>
                <Text style={styles.small}>Tap to use this location</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {!loading && value.trim().length >= 3 && results.length === 0 && (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyIcon}>📭</Text>
          <Text style={styles.emptyTitle}>{searchError ? "Address search unavailable" : "No address found"}</Text>
          <Text style={styles.emptyText}>
            {searchError || "Try another street, landmark, market, hospital or school in your selected state."}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 12, zIndex: 100 },
  label: { fontSize: 15, fontWeight: "900", color: "#0f172a", marginBottom: 8 },
  inputWrapper: { position: "relative", justifyContent: "center" },
  input: {
    height: 58, borderRadius: 18, backgroundColor: "#ffffff",
    borderWidth: 1, borderColor: "#dbe4ee", paddingLeft: 48, paddingRight: 50,
    color: "#0f172a", fontSize: 15, fontWeight: "700",
  },
  iconBox: { position: "absolute", left: 16, zIndex: 10, alignItems: "center", justifyContent: "center" },
  icon: { fontSize: 20 },
  loader: { position: "absolute", right: 16 },
  results: {
    marginTop: 8, backgroundColor: "#ffffff", borderRadius: 18, overflow: "hidden",
    borderWidth: 1, borderColor: "#e2e8f0", shadowColor: "#000", shadowOpacity: 0.12,
    shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 8, maxHeight: 300,
  },
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#f1f5f9" },
  rowIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#eff6ff", alignItems: "center", justifyContent: "center", marginRight: 12 },
  pin: { fontSize: 18 },
  rowBody: { flex: 1 },
  description: { color: "#0f172a", fontSize: 14, fontWeight: "800", lineHeight: 20 },
  small: { marginTop: 4, color: "#64748b", fontSize: 12, fontWeight: "600" },
  emptyBox: { marginTop: 10, borderRadius: 18, backgroundColor: "#ffffff", borderWidth: 1, borderColor: "#e2e8f0", padding: 20, alignItems: "center" },
  emptyIcon: { fontSize: 34, marginBottom: 8 },
  emptyTitle: { fontSize: 15, fontWeight: "900", color: "#0f172a" },
  emptyText: { marginTop: 6, textAlign: "center", color: "#64748b", fontSize: 13, lineHeight: 20 },
});
