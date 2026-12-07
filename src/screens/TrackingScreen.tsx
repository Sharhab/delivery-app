import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  View,
  Text,
  StyleSheet,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../types/navigation";
import { api } from "../api/clients";

type Props = NativeStackScreenProps<RootStackParamList, "Tracking">;

type OrderDetails = {
  _id?: string;
  type?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  note?: string;
  paymentStatus?: "pending" | "paid" | "failed";
  orderStatus?: string;
  assignedRiderName?: string;
  assignedRiderPhone?: string;
  shopSnapshot?: { name?: string; address?: string; logoUrl?: string };
  rider?: {
    bike?: { name?: string; description?: string };
    pickup?: { address?: string };
    dropoff?: { address?: string };
    distanceKm?: number;
  };
  subtotal?: number;
  deliveryFee?: number;
  total?: number;
  paystackRef?: string;
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Waiting for confirmation",
  confirmed: "Order confirmed",
  preparing: "Being prepared",
  ready: "Ready for pickup",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const money = (value?: number) =>
  `₦${Number(value || 0).toLocaleString("en-NG")}`;

export default function TrackingScreen({ route }: Props) {
  const { orderId, shopId, paystackRef, trackingToken } = route.params || {};
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrder = useCallback(async (showLoader = false) => {
    if (!orderId) {
      setError("Order reference is missing.");
      setLoading(false);
      return;
    }
    try {
      if (showLoader) setLoading(true);
      setError("");
      if (!trackingToken) {
        throw new Error("Private tracking access is missing. Please contact AW Delivery support with your order reference.");
      }
      const result = await api.get<OrderDetails>(
        `/orders/${encodeURIComponent(orderId)}`,
        { "x-order-tracking-token": trackingToken }
      );
      setOrder(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load order details.");
    } finally {
      setLoading(false);
    }
  }, [orderId, trackingToken]);

  useEffect(() => {
    loadOrder(true);
    const interval = setInterval(() => loadOrder(false), 20000);
    return () => clearInterval(interval);
  }, [loadOrder]);

  const riderPhone = order?.paymentStatus === "paid"
    ? String(order.assignedRiderPhone || "").trim()
    : "";

  const callRider = async () => {
    if (!riderPhone) return;
    try {
      await Linking.openURL(`tel:${riderPhone}`);
    } catch {
      setError("Your device could not open the phone dialer.");
    }
  };

  const status = order?.orderStatus
    ? STATUS_LABELS[order.orderStatus] || order.orderStatus
    : "Status not available";

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.iconWrap}><Text style={styles.icon}>📦</Text></View>
      <Text style={styles.title}>Order tracking</Text>
      <Text style={styles.message}>Your order and delivery information updates automatically.</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Current status</Text>
        {loading && !order ? <ActivityIndicator color="#0f766e" style={styles.loader} /> : <Text style={styles.status}>{status}</Text>}

        {!!order?.shopSnapshot?.logoUrl && (
          <Image source={{ uri: order.shopSnapshot.logoUrl }} style={styles.shopImage} resizeMode="cover" />
        )}
        {!!order?.shopSnapshot?.name && <><Text style={styles.label}>Restaurant</Text><Text style={styles.value}>{order.shopSnapshot.name}</Text></>}
        {!!order?.shopSnapshot?.address && <><Text style={styles.label}>Pickup address</Text><Text style={styles.value}>{order.shopSnapshot.address}</Text></>}

        <Text style={styles.sectionTitle}>Delivery details</Text>
        <Text style={styles.label}>Customer</Text>
        <Text style={styles.value}>{order?.customerName || "—"}</Text>
        <Text style={styles.label}>Customer phone</Text>
        <Text style={styles.value}>{order?.customerPhone || "—"}</Text>
        <Text style={styles.label}>Drop-off address</Text>
        <Text style={styles.value}>{order?.deliveryAddress || order?.rider?.dropoff?.address || "—"}</Text>
        {!!order?.note && <><Text style={styles.label}>Requested items / instructions</Text><Text style={styles.value}>{order.note}</Text></>}

        <Text style={styles.sectionTitle}>Delivery and payment</Text>
        {!!order?.rider?.bike?.name && <><Text style={styles.label}>Delivery option</Text><Text style={styles.value}>{order.rider.bike.name}</Text></>}
        {Number.isFinite(Number(order?.rider?.distanceKm)) && Number(order?.rider?.distanceKm) > 0 && (
          <><Text style={styles.label}>Delivery distance</Text><Text style={styles.value}>{Number(order?.rider?.distanceKm).toFixed(2)} km</Text></>
        )}
        <Text style={styles.label}>Delivery fee</Text>
        <Text style={styles.value}>{money(order?.deliveryFee)}</Text>
        {Number(order?.subtotal || 0) > 0 && <><Text style={styles.label}>Items subtotal</Text><Text style={styles.value}>{money(order?.subtotal)}</Text></>}
        <Text style={styles.label}>Total paid</Text>
        <Text style={styles.total}>{money(order?.total)}</Text>
        <Text style={styles.label}>Payment status</Text>
        <Text style={styles.value}>{order?.paymentStatus ? order.paymentStatus.toUpperCase() : "—"}</Text>
        {!!(order?.paystackRef || paystackRef) && <><Text style={styles.label}>Payment reference</Text><Text style={styles.value}>{order?.paystackRef || paystackRef}</Text></>}
        <Text style={styles.label}>Order ID</Text>
        <Text style={styles.value}>{order?._id || orderId || shopId || "—"}</Text>

        <Text style={styles.sectionTitle}>Assigned rider</Text>
        {riderPhone ? (
          <>
            <Text style={styles.value}>{order?.assignedRiderName || "Rider assigned"}</Text>
            <Text style={styles.phone}>{riderPhone}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Call assigned rider" onPress={callRider} style={styles.callButton}>
              <Text style={styles.callButtonText}>Call rider</Text>
            </Pressable>
          </>
        ) : (
          <Text style={styles.value}>A rider has not been assigned yet. This section will update automatically when the admin assigns one.</Text>
        )}
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}
      <Pressable accessibilityRole="button" onPress={() => loadOrder(true)} style={styles.refreshButton}>
        <Text style={styles.refreshText}>Refresh order details</Text>
      </Pressable>
      <Text style={styles.note}>Your delivery fee is calculated from the restaurant pickup GPS location to your delivery location. Rider live location is not available yet.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f8fafc" },
  container: { padding: 20, paddingBottom: 36 },
  iconWrap: { width: 76, height: 76, borderRadius: 24, backgroundColor: "#e0f2fe", alignItems: "center", justifyContent: "center", alignSelf: "center", marginBottom: 16, marginTop: 12 },
  icon: { fontSize: 36 },
  title: { fontSize: 25, fontWeight: "900", color: "#0f172a", textAlign: "center" },
  message: { marginTop: 8, color: "#475569", fontSize: 14, lineHeight: 21, textAlign: "center" },
  card: { marginTop: 22, padding: 18, borderRadius: 18, backgroundColor: "#fff", borderWidth: 1, borderColor: "#e2e8f0" },
  sectionTitle: { marginTop: 22, paddingTop: 14, borderTopWidth: 1, borderTopColor: "#e2e8f0", color: "#0f172a", fontSize: 15, fontWeight: "900" },
  label: { marginTop: 12, color: "#64748b", fontSize: 11, fontWeight: "800", textTransform: "uppercase" },
  status: { marginTop: 5, color: "#0f766e", fontSize: 17, fontWeight: "900" },
  value: { marginTop: 4, color: "#0f172a", fontSize: 14, lineHeight: 21 },
  total: { marginTop: 4, color: "#0f766e", fontSize: 21, fontWeight: "900" },
  phone: { marginTop: 5, color: "#0f172a", fontSize: 19, fontWeight: "900" },
  shopImage: { width: "100%", height: 150, borderRadius: 14, marginTop: 14, backgroundColor: "#e2e8f0" },
  loader: { marginTop: 12, alignSelf: "flex-start" },
  callButton: { marginTop: 12, paddingVertical: 13, borderRadius: 12, backgroundColor: "#0f766e", alignItems: "center" },
  callButtonText: { color: "#fff", fontSize: 15, fontWeight: "800" },
  refreshButton: { marginTop: 14, padding: 13, borderRadius: 12, borderWidth: 1, borderColor: "#cbd5e1", alignItems: "center", backgroundColor: "#fff" },
  refreshText: { color: "#334155", fontWeight: "700" },
  error: { marginTop: 12, color: "#b91c1c", textAlign: "center", fontSize: 13 },
  note: { marginTop: 16, color: "#64748b", fontSize: 12, lineHeight: 18, textAlign: "center" },
});
