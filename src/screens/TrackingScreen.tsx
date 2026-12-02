import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';

type LatLng = { latitude: number; longitude: number };

export default function TrackingScreen({ route }: any) {
  const { orderId, shopId, paystackRef } = route.params || {};

  const mapRef = useRef<MapView | null>(null);

  const [userLoc, setUserLoc] = useState<LatLng | null>(null);
  const [driverLoc, setDriverLoc] = useState<LatLng | null>(null);

  const [statusText, setStatusText] = useState('Finding a rider… 🛰️');

  // Get user location + init driver location
  useEffect(() => {
    let mounted = true;

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        if (mounted) setStatusText('Location permission needed to track delivery.');
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      const user = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };

      if (!mounted) return;

      setUserLoc(user);

      // Start driver a bit away
      const startDriver = { latitude: user.latitude + 0.01, longitude: user.longitude - 0.01 };
      setDriverLoc(startDriver);

      // After a moment, show “on the way”
      setTimeout(() => {
        if (mounted) setStatusText('Driver is on the way 🚴');
      }, 1200);
    })();

    return () => {
      mounted = false;
    };
  }, []);

  // Simulate driver moving towards user (stable interval; no dependency loop)
  useEffect(() => {
    if (!userLoc) return;

    const id = setInterval(() => {
      setDriverLoc((prev) => {
        if (!prev) return prev;

        const lat = prev.latitude + (userLoc.latitude - prev.latitude) * 0.10;
        const lng = prev.longitude + (userLoc.longitude - prev.longitude) * 0.10;

        const next = { latitude: lat, longitude: lng };

        // Update status when close
        const dLat = Math.abs(userLoc.latitude - lat);
        const dLng = Math.abs(userLoc.longitude - lng);

        if (dLat < 0.0015 && dLng < 0.0015) {
          setStatusText('Arriving now… 🚪');
        }

        return next;
      });
    }, 1200);

    return () => clearInterval(id);
  }, [userLoc]);

  // Region fallback (Lagos) or user region
  const region = useMemo(() => {
    if (!userLoc) {
      return {
        latitude: 6.5244,
        longitude: 3.3792,
        latitudeDelta: 0.08,
        longitudeDelta: 0.08,
      };
    }
    return {
      latitude: userLoc.latitude,
      longitude: userLoc.longitude,
      latitudeDelta: 0.05,
      longitudeDelta: 0.05,
    };
  }, [userLoc]);

  // Fit map to both markers when available
  useEffect(() => {
    if (!mapRef.current || !userLoc || !driverLoc) return;

    mapRef.current.fitToCoordinates([userLoc, driverLoc], {
      edgePadding: { top: 120, right: 60, bottom: 80, left: 60 },
      animated: true,
    });
  }, [userLoc, driverLoc]);

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.top}>
        <Text style={styles.title}>Order Tracking</Text>

        <Text style={styles.sub}>Order ID: {orderId}</Text>
        {!!shopId && <Text style={styles.sub}>Shop: {shopId}</Text>}
        {!!paystackRef && <Text style={styles.sub}>Paystack Ref: {paystackRef}</Text>}

        <Text style={styles.badge}>{statusText}</Text>
      </View>

      <MapView
ref={(r) => {
  mapRef.current = r;
}}
style={{ flex: 1 }}
        initialRegion={region}
        region={region}
      >
        {userLoc && <Marker coordinate={userLoc} title="You" />}
        {driverLoc && <Marker coordinate={driverLoc} title="Driver" />}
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
  title: { fontSize: 18, fontWeight: '900' },
  sub: { marginTop: 4, color: '#555' },
  badge: { marginTop: 10, fontWeight: '900', color: '#0a7' },
});