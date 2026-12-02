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
import { isKadunaAddress } from "../utils/serviceArea";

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
  function isInsideKaduna(point: LatLng) {
    return (
      point.latitude >= 10.25 &&
      point.latitude <= 10.80 &&
      point.longitude >= 7.10 &&
      point.longitude <= 7.80
    );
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

        const token =
          process.env.EXPO_PUBLIC_MAPBOX_TOKEN;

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

              // Kaduna city bias
              proximity: "7.4381,10.5222",

              // Kaduna State search box
              bbox: "7.10,10.25,7.80,10.80",

              // Better search types
              types:
                "address,poi,place,locality,neighborhood",
            },
          }
        );

        const features =
          (response.data.features || []).filter(
            (item: Suggestion) => {
              const name =
                item.place_name.toLowerCase();

              return (
                name.includes("kaduna") ||
                name.includes("barnawa") ||
                name.includes("kawo") ||
                name.includes("malali") ||
                name.includes("ungwan") ||
                name.includes("tudun") ||
                name.includes("sabon") ||
                name.includes("narayi") ||
                name.includes("gonin") ||
                name.includes("kabala")
              );
            }
          );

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

    if (
      !isKadunaAddress(address) ||
      !isInsideKaduna(point)
    ) {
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
            hospital or school in Kaduna.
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