import React, { useEffect, useMemo, useRef } from "react";
import { View, Text, StyleSheet } from "react-native";
import MapView, { Marker, Polyline, Region } from "react-native-maps";

type LatLng = {
  latitude: number;
  longitude: number;
};

type RiderTrackingParams = {
  orderId?: string;
  pickup?: LatLng & { address?: string };
  dropoff?: LatLng & { address?: string };
  driverLocation?: LatLng | null;
  status?: string;
  amount?: number;
  paystackRef?: string;
  bike?: { name?: string };
  distanceKm?: number;
};

function getStatusLabel(status?: string) {
  const labels: Record<string, string> = {
    pending: "Request received — waiting for a rider",
    assigning: "Finding an available rider",
    assigned: "Rider assigned",
    accepted: "Rider has accepted your request",
    to_pickup: "Rider is heading to pickup",
    arrived_at_pickup: "Rider has arrived at pickup",
    picked_up: "Package picked up",
    on_the_way: "Rider is on the way to dropoff",
    arrived_at_dropoff: "Rider has arrived at dropoff",
    delivered: "Delivered",
    cancelled: "Delivery cancelled",
  };

  if (!status) {
    return "Payment received — waiting for rider assignment";
  }

  return labels[status] || status.replace(/[_-]/g, " ");
}

export default function RiderTrackingScreen({ route }: any) {
  const params = (route.params || {}) as RiderTrackingParams;
  const {
    orderId,
    pickup,
    dropoff,
    driverLocation,
    status,
    amount,
    paystackRef,
    bike,
    distanceKm,
  } = params;

  const mapRef = useRef<MapView | null>(null);

  const pickupLoc: LatLng | null =
    pickup &&
    Number.isFinite(pickup.latitude) &&
    Number.isFinite(pickup.longitude)
      ? { latitude: pickup.latitude, longitude: pickup.longitude }
      : null;

  const dropoffLoc: LatLng | null =
    dropoff &&
    Number.isFinite(dropoff.latitude) &&
    Number.isFinite(dropoff.longitude)
      ? { latitude: dropoff.latitude, longitude: dropoff.longitude }
      : null;

  const riderLoc: LatLng | null =
    driverLocation &&
    Number.isFinite(driverLocation.latitude) &&
    Number.isFinite(driverLocation.longitude)
      ? driverLocation
      : null;

  const region: Region = useMemo(() => {
    const center = pickupLoc || dropoffLoc || {
      latitude: 10.5105,
      longitude: 7.4165,
    };

    return {
      latitude: center.latitude,
      longitude: center.longitude,
      latitudeDelta: 0.05,
      longitudeDelta: 0.05,
    };
  }, [
    pickupLoc?.latitude,
    pickupLoc?.longitude,
    dropoffLoc?.latitude,
    dropoffLoc?.longitude,
  ]);

  const fitMap = () => {
    if (!mapRef.current) return;

    const points = [pickupLoc, dropoffLoc, riderLoc].filter(
      (point): point is LatLng => point !== null
    );

    if (points.length > 1) {
      mapRef.current.fitToCoordinates(points, {
        edgePadding: { top: 100, right: 50, bottom: 70, left: 50 },
        animated: true,
      });
    } else if (points.length === 1) {
      mapRef.current.animateToRegion(
        {
          ...points[0],
          latitudeDelta: 0.025,
          longitudeDelta: 0.025,
        },
        500
      );
    }
  };

  useEffect(() => {
    fitMap();
  }, [
    pickupLoc?.latitude,
    pickupLoc?.longitude,
    dropoffLoc?.latitude,
    dropoffLoc?.longitude,
    riderLoc?.latitude,
    riderLoc?.longitude,
  ]);

  return (
    <View style={styles.container}>
      <View style={styles.top}>
        <Text style={styles.title}>Rider Tracking</Text>

        {!!orderId && <Text style={styles.sub}>Order ID: {orderId}</Text>}
        {!!paystackRef && (
          <Text style={styles.sub}>Payment reference: {paystackRef}</Text>
        )}
        {!!bike?.name && <Text style={styles.sub}>Bike: {bike.name}</Text>}
        {typeof distanceKm === "number" && distanceKm > 0 && (
          <Text style={styles.sub}>
            Distance: {distanceKm.toFixed(1)} km
          </Text>
        )}
        {typeof amount === "number" && amount > 0 && (
          <Text style={styles.sub}>Amount: ₦{amount.toLocaleString()}</Text>
        )}

        <Text style={styles.badge}>{getStatusLabel(status)}</Text>

        <View style={styles.addrWrap}>
          <Text style={styles.addrLabel}>Pickup</Text>
          <Text style={styles.addrText}>{pickup?.address || "—"}</Text>

          <Text style={[styles.addrLabel, styles.dropoffLabel]}>Dropoff</Text>
          <Text style={styles.addrText}>{dropoff?.address || "—"}</Text>
        </View>

        {!riderLoc && (
          <Text style={styles.helper}>
            Rider location will appear here when the assigned rider starts
            sharing their location.
          </Text>
        )}
      </View>

      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={region}
        onMapReady={fitMap}
        loadingEnabled
        showsUserLocation={false}
        showsMyLocationButton={false}
      >
        {pickupLoc && (
          <Marker coordinate={pickupLoc} title="Pickup" pinColor="green" />
        )}
        {dropoffLoc && (
          <Marker coordinate={dropoffLoc} title="Dropoff" pinColor="red" />
        )}
        {riderLoc && <Marker coordinate={riderLoc} title="Rider" />}

        {pickupLoc && dropoffLoc && (
          <Polyline
            coordinates={[pickupLoc, dropoffLoc]}
            strokeWidth={4}
            strokeColor="#1677FF"
          />
        )}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  top: {
    padding: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.06)",
  },
  title: {
    fontSize: 18,
    fontWeight: "900",
    color: "#111",
  },
  sub: {
    marginTop: 4,
    color: "#555",
  },
  badge: {
    marginTop: 10,
    fontWeight: "900",
    color: "#087A55",
  },
  addrWrap: {
    marginTop: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "rgba(0,0,0,0.04)",
  },
  addrLabel: {
    fontWeight: "900",
    color: "#111",
  },
  dropoffLabel: {
    marginTop: 8,
  },
  addrText: {
    marginTop: 4,
    color: "#444",
  },
  helper: {
    marginTop: 10,
    color: "#666",
    fontSize: 12,
    lineHeight: 18,
  },
  map: {
    flex: 1,
  },
});
