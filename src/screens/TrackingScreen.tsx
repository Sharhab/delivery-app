import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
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
  paymentStatus?: "pending" | "paid" | "failed";
  orderStatus?: string;
  assignedRiderName?: string;
  assignedRiderPhone?: string;
  shopSnapshot?: {
    name?: string;
    address?: string;
  };
  total?: number;
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Waiting for shop confirmation",
  confirmed: "Order confirmed",
  preparing: "Being prepared",
  ready: "Ready for pickup",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function TrackingScreen({ route }: Props) {
  const { orderId, shopId, paystackRef, trackingToken } = route.params || {};
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrder = useCallback(async () => {
    if (!orderId) {
      setError("Order reference is missing.");
      setLoading(false);
      return;
    }

    try {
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
      setError(
        err instanceof Error ? err.message : "Unable to load order details."
      );
    } finally {
      setLoading(false);
    }
  }, [orderId, trackingToken]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const riderPhone =
    order?.paymentStatus === "paid"
      ? String(order.assignedRiderPhone || "").trim()
      : "";

  const callRider = async () => {
    if (!riderPhone) return;
    const phoneUrl = `tel:${riderPhone}`;
    try {
      await Linking.openURL(phoneUrl);
    } catch {
      setError("Your device could not open the phone dialer.");
    }
  };

  const status =
    order?.orderStatus && STATUS_LABELS[order.orderStatus]
      ? STATUS_LABELS[order.orderStatus]
      : order?.orderStatus || "Status not available";

  return (
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <Text style={styles.icon}>📦</Text>
      </View>

      <Text style={styles.title}>Order tracking</Text>
      <Text style={styles.message}>
        Your order details and assigned rider contact will appear here.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Current status</Text>
        {loading ? (
          <ActivityIndicator color="#0f766e" style={styles.loader} />
        ) : (
          <Text style={styles.status}>{status}</Text>
        )}

        {!!order?.shopSnapshot?.name && (
          <>
            <Text style={styles.label}>Restaurant</Text>
            <Text style={styles.value}>{order.shopSnapshot.name}</Text>
          </>
        )}

        {!!order?.shopSnapshot?.address && (
          <>
            <Text style={styles.label}>Restaurant address</Text>
            <Text style={styles.value}>{order.shopSnapshot.address}</Text>
          </>
        )}

        {!!orderId && (
          <>
            <Text style={styles.label}>Order ID</Text>
            <Text style={styles.value}>{orderId}</Text>
          </>
        )}

        {!!shopId && !order?.shopSnapshot?.name && (
          <>
            <Text style={styles.label}>Shop reference</Text>
            <Text style={styles.value}>{shopId}</Text>
          </>
        )}

        {!!paystackRef && (
          <>
            <Text style={styles.label}>Payment reference</Text>
            <Text style={styles.value}>{paystackRef}</Text>
          </>
        )}

        {order?.paymentStatus === "paid" && (
          <>
            <Text style={styles.label}>Assigned rider phone</Text>
            {riderPhone ? (
              <>
                {!!order?.assignedRiderName && <Text style={styles.value}>{order.assignedRiderName}</Text>}
                <Text style={styles.phone}>{riderPhone}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Call assigned rider"
                  onPress={callRider}
                  style={styles.callButton}
                >
                  <Text style={styles.callButtonText}>Call rider</Text>
                </Pressable>
              </>
            ) : (
              <Text style={styles.value}>
                Rider contact has not been assigned yet.
              </Text>
            )}
          </>
        )}

        {order?.paymentStatus && (
          <>
            <Text style={styles.label}>Payment</Text>
            <Text style={styles.value}>
              {order.paymentStatus === "paid"
                ? "Paid"
                : order.paymentStatus.charAt(0).toUpperCase() +
                  order.paymentStatus.slice(1)}
            </Text>
          </>
        )}

        {!!order?.total && (
          <>
            <Text style={styles.label}>Order total</Text>
            <Text style={styles.value}>
              ₦{Number(order.total).toLocaleString("en-NG")}
            </Text>
          </>
        )}
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}

      {!loading && (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setLoading(true);
            loadOrder();
          }}
          style={styles.refreshButton}
        >
          <Text style={styles.refreshText}>Refresh order details</Text>
        </Pressable>
      )}

      <Text style={styles.note}>
        Rider location is not shown unless live tracking is supported by the
        service. This screen displays only status information received from
        the server.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
    padding: 24,
    justifyContent: "center",
  },
  iconWrap: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: "#e0f2fe",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 20,
  },
  icon: { fontSize: 36 },
  title: {
    fontSize: 25,
    fontWeight: "900",
    color: "#0f172a",
    textAlign: "center",
  },
  message: {
    marginTop: 10,
    color: "#475569",
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
  },
  card: {
    marginTop: 26,
    padding: 18,
    borderRadius: 18,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  label: {
    marginTop: 12,
    color: "#64748b",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  status: {
    marginTop: 5,
    color: "#0f766e",
    fontSize: 16,
    fontWeight: "800",
  },
  value: {
    marginTop: 4,
    color: "#0f172a",
    fontSize: 14,
  },
  phone: {
    marginTop: 5,
    color: "#0f172a",
    fontSize: 19,
    fontWeight: "900",
  },
  loader: { marginTop: 12, alignSelf: "flex-start" },
  callButton: {
    marginTop: 12,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: "#6d28d9",
    alignItems: "center",
  },
  callButtonText: { color: "#fff", fontSize: 15, fontWeight: "800" },
  refreshButton: {
    marginTop: 14,
    padding: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  refreshText: { color: "#334155", fontWeight: "700" },
  error: {
    marginTop: 12,
    color: "#b91c1c",
    textAlign: "center",
    fontSize: 13,
  },
  note: {
    marginTop: 18,
    color: "#64748b",
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
});
