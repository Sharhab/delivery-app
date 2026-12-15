import React, { useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import axios from "axios";
import { isAddressInState } from "../utils/serviceArea";
import { getServiceLocation } from "../store/serviceLocation";

type LatLng = {
  latitude: number;
  longitude: number;
};

type Props = {
  label: string;
  placeholder: string;
  icon: string;
  value: string;
  onChangeAddress: (address: string) => void;
  onSelectLocation: (
    location: LatLng,
    address: string
  ) => void;
  onServiceAreaFail?: () => void;
  disabled?: boolean;
};

type Suggestion = {
  id: string;
  place_name: string;
  center: [number, number];
};

export default function LocationSearchInput({
  label,
  placeholder,
  icon,
  value,
  onChangeAddress,
  onSelectLocation,
  onServiceAreaFail,
  disabled,
}: Props) {
  const [loading, setLoading] = useState(false);

  const [results, setResults] = useState<Suggestion[]>([]);

const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function isInsideState(point: LatLng, state: string) {
    // Broad state-level guardrails; address/state is also checked against Mapbox results.
    const key = state.trim().toLowerCase();
    if (key === "kano") return point.latitude >= 11.0 && point.latitude <= 13.2 && point.longitude >= 7.5 && point.longitude <= 9.5;
    if (key === "kaduna") return point.latitude >= 9.2 && point.latitude <= 11.8 && point.longitude >= 6.0 && point.longitude <= 8.8;
    return false;
  }

  async function searchLocation(text: string) {
    onChangeAddress(text);

    if (timer.current) {
      clearTimeout(timer.current);
    }

    if (text.trim().length < 3) {
      setResults([]);
      return;
    }

    timer.current = setTimeout(async () => {
      try {
        setLoading(true);

        const token = process.env.EXPO_PUBLIC_MAPBOX_TOKEN;
        const serviceLocation = await getServiceLocation();
        if (!serviceLocation) { setResults([]); return; }
        const state = serviceLocation.state;

        const response = await axios.get(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
            text
          )}.json`,
          {
            params: {
              access_token: token,

              country: "ng",

              language: "en",

              autocomplete: true,

              limit: 8,

              proximity: state.toLowerCase() === "kano" ? "8.5167,12.0000" : "7.4381,10.5222",
              bbox: state.toLowerCase() === "kano" ? "7.5,11.0,9.5,13.2" : "6.0,9.2,8.8,11.8",

              // Better search types
              types:
                "address,poi,place,locality,neighborhood",
            },
          }
        );

        const features = (response.data.features || []).filter((item: Suggestion) => {
          const point = { latitude: item.center[1], longitude: item.center[0] };
          return isAddressInState(item.place_name, state) && isInsideState(point, state);
        });

        setResults(features);
      } catch (error) {
        console.log(
          "Mapbox search error",
          error
        );

        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 500);
  }

  function selectPlace(item: Suggestion) {
    const address = item.place_name;

    const point = {
      latitude: item.center[1],
      longitude: item.center[0],
    };

    const serviceLocationPromise = getServiceLocation();
    serviceLocationPromise.then(serviceLocation => {
      if (!serviceLocation || !isAddressInState(address, serviceLocation.state) || !isInsideState(point, serviceLocation.state)) {
        onServiceAreaFail?.();
        setResults([]);
        return;
      }
      onChangeAddress(address);
      onSelectLocation(point, address);
      setResults([]);
    });
    return;

    if (false) {
      onServiceAreaFail?.();
      setResults([]);
      return;
    }

    onChangeAddress(address);

    onSelectLocation(point, address);

    setResults([]);
  }

  return (
  <View style={styles.container}>
    <Text style={styles.label}>
      {icon} {label}
    </Text>

    <View style={styles.inputWrapper}>
      <View style={styles.iconBox}>
        <Text style={styles.icon}>{icon}</Text>
      </View>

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

      {loading && (
        <ActivityIndicator
          size="small"
          color="#2563eb"
          style={styles.loader}
        />
      )}
    </View>

    {results.length > 0 && (
      <View style={styles.results}>
        {results.map((item, index) => (
          <TouchableOpacity
            key={item.id || `${item.place_name}-${index}`}
            activeOpacity={0.7}
            onPress={() => selectPlace(item)}
            style={[
              styles.row,
              index === results.length - 1 && {
                borderBottomWidth: 0,
              },
            ]}
          >
            <View style={styles.rowIcon}>
              <Text style={styles.pin}>📍</Text>
            </View>

            <View style={styles.rowBody}>
              <Text
                style={styles.description}
                numberOfLines={2}
              >
                {item.place_name}
              </Text>

              <Text style={styles.small}>
                Tap to use this location
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    )}

    {!loading &&
      value.trim().length >= 3 &&
      results.length === 0 && (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyIcon}>📭</Text>

          <Text style={styles.emptyTitle}>
            No address found
          </Text>

          <Text style={styles.emptyText}>
            Try another street, landmark, market,
            hospital or school in your selected state.
          </Text>
        </View>
      )}
  </View>
);
}

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
    zIndex: 100,
  },

  label: {
    fontSize: 15,
    fontWeight: "900",
    color: "#0f172a",
    marginBottom: 8,
  },

  inputWrapper: {
    position: "relative",
    justifyContent: "center",
  },

  input: {
    height: 58,
    borderRadius: 18,
    backgroundColor: "#ffffff",

    borderWidth: 1,
    borderColor: "#dbe4ee",

    paddingLeft: 48,
    paddingRight: 50,

    color: "#0f172a",

    fontSize: 15,
    fontWeight: "700",
  },

  iconBox: {
    position: "absolute",
    left: 16,
    zIndex: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  icon: {
    fontSize: 20,
  },

  loader: {
    position: "absolute",
    right: 16,
  },

  results: {
    marginTop: 8,

    backgroundColor: "#ffffff",

    borderRadius: 18,

    overflow: "hidden",

    borderWidth: 1,
    borderColor: "#e2e8f0",

    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 5,
    },

    elevation: 8,

    maxHeight: 300,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",

    paddingHorizontal: 14,
    paddingVertical: 14,

    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },

  rowIcon: {
    width: 36,
    height: 36,

    borderRadius: 18,

    backgroundColor: "#eff6ff",

    alignItems: "center",
    justifyContent: "center",

    marginRight: 12,
  },

  pin: {
    fontSize: 18,
  },

  rowBody: {
    flex: 1,
  },

  description: {
    color: "#0f172a",
    fontSize: 14,
    fontWeight: "800",
    lineHeight: 20,
  },

  small: {
    marginTop: 4,
    color: "#64748b",
    fontSize: 12,
    fontWeight: "600",
  },

  emptyBox: {
    marginTop: 10,

    borderRadius: 18,

    backgroundColor: "#ffffff",

    borderWidth: 1,
    borderColor: "#e2e8f0",

    padding: 20,

    alignItems: "center",
  },

  emptyIcon: {
    fontSize: 34,
    marginBottom: 8,
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: "#0f172a",
  },

  emptyText: {
    marginTop: 6,
    textAlign: "center",
    color: "#64748b",
    fontSize: 13,
    lineHeight: 20,
  },
});