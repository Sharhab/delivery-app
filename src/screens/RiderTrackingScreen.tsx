import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';


type LatLng = { latitude: number; longitude: number };

export default function RiderTrackingScreen({ route }: any) {
  const { orderId, pickup, dropoff, amount, paystackRef, bike, distanceKm } =
    route.params || {};

  const mapRef = useRef<MapView | null>(null);
  const didFitMap = useRef(false);

  const pickupLoc: LatLng | null = pickup
    ? { latitude: pickup.latitude, longitude: pickup.longitude }
    : null;

  const dropoffLoc: LatLng | null = dropoff
    ? { latitude: dropoff.latitude, longitude: dropoff.longitude }
    : null;

  const [driverLoc, setDriverLoc] = useState<LatLng | null>(pickupLoc);
  const [statusText, setStatusText] = useState('Assigning a rider… 🛰️');

  useEffect(() => {
    if (!pickupLoc || !dropoffLoc) return;

    const t1 = setTimeout(() => setStatusText('Rider is heading to pickup 🚴'), 900);
    const t2 = setTimeout(() => setStatusText('Rider arrived at pickup 📦'), 4200);
    const t3 = setTimeout(() => setStatusText('Picked up! On the way to dropoff 🛣️'), 6200);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [pickupLoc?.latitude, pickupLoc?.longitude, dropoffLoc?.latitude, dropoffLoc?.longitude]);

  useEffect(() => {
    if (!pickupLoc || !dropoffLoc) return;

    setDriverLoc(pickupLoc);

    const id = setInterval(() => {
      setDriverLoc((prev) => {
        if (!prev) return prev;

        const lat = prev.latitude + (dropoffLoc.latitude - prev.latitude) * 0.1;
        const lng = prev.longitude + (dropoffLoc.longitude - prev.longitude) * 0.1;

        const next = { latitude: lat, longitude: lng };

        const dLat = Math.abs(dropoffLoc.latitude - lat);
        const dLng = Math.abs(dropoffLoc.longitude - lng);

        if (dLat < 0.0012 && dLng < 0.0012) {
          setStatusText('Arriving at dropoff… 🚪');
        }

        if (dLat < 0.0005 && dLng < 0.0005) {
          setStatusText('Delivered ✅');
          clearInterval(id);
          return dropoffLoc;
        }

        return next;
      });
    }, 1200);

    return () => clearInterval(id);
  }, [pickupLoc?.latitude, pickupLoc?.longitude, dropoffLoc?.latitude, dropoffLoc?.longitude]);

  useEffect(() => {
    if (didFitMap.current) return;
    if (!mapRef.current) return;
    if (!pickupLoc || !dropoffLoc) return;

    didFitMap.current = true;

    mapRef.current.fitToCoordinates([pickupLoc, dropoffLoc], {
      edgePadding: { top: 120, right: 60, bottom: 90, left: 60 },
      animated: true,
    });
  }, [pickupLoc?.latitude, pickupLoc?.longitude, dropoffLoc?.latitude, dropoffLoc?.longitude]);

  const region = useMemo(() => {
    if (pickupLoc) {
      return {
        latitude: pickupLoc.latitude,
        longitude: pickupLoc.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
    }

    return {
      latitude: 6.5244,
      longitude: 3.3792,
      latitudeDelta: 0.08,
      longitudeDelta: 0.08,
    };
  }, [pickupLoc?.latitude, pickupLoc?.longitude]);

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.top}>
        <Text style={styles.title}>Rider Tracking</Text>

        {!!orderId && <Text style={styles.sub}>Order ID: {orderId}</Text>}
        {!!paystackRef && <Text style={styles.sub}>Paystack Ref: {paystackRef}</Text>}
        {!!bike?.name && <Text style={styles.sub}>Bike: {bike.name}</Text>}
        {!!distanceKm && (
          <Text style={styles.sub}>Distance: {Number(distanceKm).toFixed(1)} km</Text>
        )}
        {!!amount && (
          <Text style={styles.sub}>Amount: ₦{Number(amount).toLocaleString()}</Text>
        )}

        <Text style={styles.badge}>{statusText}</Text>

        <View style={styles.addrWrap}>
          <Text style={styles.addrLabel}>Pickup</Text>
          <Text style={styles.addrText}>{pickup?.address || '—'}</Text>

          <Text style={[styles.addrLabel, { marginTop: 8 }]}>Dropoff</Text>
          <Text style={styles.addrText}>{dropoff?.address || '—'}</Text>
        </View>
      </View>

      <MapView
        ref={(r) => {
          mapRef.current = r;
        }}
        style={{ flex: 1 }}
        initialRegion={region}
      >
        {pickupLoc && <Marker coordinate={pickupLoc} title="Pickup" />}
        {dropoffLoc && <Marker coordinate={dropoffLoc} title="Dropoff" />}
        {driverLoc && <Marker coordinate={driverLoc} title="Rider" />}

        {pickupLoc && dropoffLoc && (
          <Polyline coordinates={[pickupLoc, dropoffLoc]} strokeWidth={4} />
        )}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  top: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
  },
  sub: {
    marginTop: 4,
    color: '#555',
  },
  badge: {
    marginTop: 10,
    fontWeight: '900',
    color: '#0a7',
  },
  addrWrap: {
    marginTop: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
  addrLabel: {
    fontWeight: '900',
    color: '#111',
  },
  addrText: {
    marginTop: 4,
    color: '#444',
  },
});