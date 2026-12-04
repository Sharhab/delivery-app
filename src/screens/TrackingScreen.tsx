import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../types/navigation";

type Props = NativeStackScreenProps<RootStackParamList, "Tracking">;

export default function TrackingScreen({ route }: Props) {
  const { orderId, shopId, paystackRef } = route.params || {};

  return (
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <Text style={styles.icon}>📦</Text>
      </View>

      <Text style={styles.title}>Order received</Text>
      <Text style={styles.message}>
        Your payment has been processed and your order has been received.
        Delivery updates will appear here when the shop and rider provide them.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Current status</Text>
        <Text style={styles.status}>Waiting for shop confirmation</Text>

        {!!orderId && (
          <>
            <Text style={styles.label}>Order ID</Text>
            <Text style={styles.value}>{orderId}</Text>
          </>
        )}

        {!!shopId && (
          <>
            <Text style={styles.label}>Shop</Text>
            <Text style={styles.value}>{shopId}</Text>
          </>
        )}

        {!!paystackRef && (
          <>
            <Text style={styles.label}>Payment reference</Text>
            <Text style={styles.value}>{paystackRef}</Text>
          </>
        )}
      </View>

      <Text style={styles.note}>
        Live driver location is not available yet. This screen will not display
        a simulated rider or estimated movement.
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
  note: {
    marginTop: 18,
    color: "#64748b",
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
  },
});
