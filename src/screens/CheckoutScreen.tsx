import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  ScrollView,
} from "react-native";
import { useCart } from "../store/cart";
import { api } from "../api/clients";
import { getServiceLocation } from "../store/serviceLocation";

export default function CheckoutScreen({ navigation }: any) {
  const { lines, total, clear, shopIdInCart } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = useMemo(() => {
    return (
      !!shopIdInCart &&
      lines.length > 0 &&
      customerName.trim().length >= 2 &&
      customerPhone.trim().length >= 5 &&
      address.trim().length >= 5 &&
      total > 0
    );
  }, [shopIdInCart, lines.length, customerName, customerPhone, address, total]);

  async function placeOrder() {
    if (!shopIdInCart) {
      return Alert.alert("Cart error", "No shop found in cart.");
    }

    if (!canSubmit) {
      return Alert.alert("Missing details", "Please complete all required fields.");
    }

    try {
      setSubmitting(true);

      const serviceLocation = await getServiceLocation();
      if (!serviceLocation?.tenantId) throw new Error("Please select a service location first.");
      const payload = {
        tenantId: serviceLocation.tenantId,
        shopId: shopIdInCart,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        deliveryAddress: address.trim(),
        note: note.trim(),
        paymentMethod: "cash",
        items: lines.map((line) => ({
          itemId: line.item.id,
          qty: line.qty,
        })),
      };

      const order = await api.post<any>("/orders", payload);

      clear();

      navigation.replace("Tracking", {
        orderId: order._id,
        shopId: shopIdInCart,
      });
    } catch (e: any) {
      let message = "Failed to place order";
      try {
        const parsed = JSON.parse(e?.message || "{}");
        message = parsed.message || message;
      } catch {
        message = e?.message || message;
      }
      Alert.alert("Order failed", message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.h1}>Delivery Details</Text>

      <Text style={styles.label}>Customer Name</Text>
      <TextInput
        value={customerName}
        onChangeText={setCustomerName}
        placeholder="Enter your full name"
        style={styles.input}
      />

      <Text style={styles.label}>Phone Number</Text>
      <TextInput
        value={customerPhone}
        onChangeText={setCustomerPhone}
        placeholder="Enter phone number"
        style={styles.input}
        keyboardType="phone-pad"
      />

      <Text style={styles.label}>Address</Text>
      <TextInput
        value={address}
        onChangeText={setAddress}
        placeholder="Enter delivery address"
        style={styles.input}
      />

      <Text style={styles.label}>Note (optional)</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Gate code, call on arrival, etc."
        style={[styles.input, styles.noteInput]}
        multiline
      />

      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.sumLabel}>Items</Text>
          <Text style={styles.sumValue}>{lines.length}</Text>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.sumLabel}>Total</Text>
          <Text style={styles.sumValue}>₦{total.toLocaleString()}</Text>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.sumLabel}>Payment</Text>
          <Text style={styles.sumValue}>Cash on delivery</Text>
        </View>
      </View>

      <Pressable
        style={[styles.payBtn, { opacity: canSubmit && !submitting ? 1 : 0.5 }]}
        disabled={!canSubmit || submitting}
        onPress={placeOrder}
      >
        <Text style={styles.payText}>
          {submitting ? "Placing Order..." : "Place Order"}
        </Text>
        <Text style={styles.payText}>₦{total.toLocaleString()}</Text>
      </Pressable>

      <Text style={styles.small}>
        Your order will be saved to the real backend and appear in admin orders.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
    backgroundColor: "#f8fafc",
    flexGrow: 1,
  },
  h1: {
    fontSize: 22,
    fontWeight: "900",
    color: "#111827",
    marginBottom: 10,
  },
  label: {
    marginTop: 12,
    marginBottom: 6,
    fontWeight: "800",
    color: "#111827",
  },
  input: {
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.08)",
  },
  noteInput: {
    minHeight: 90,
    textAlignVertical: "top",
  },
  summaryCard: {
    marginTop: 18,
    padding: 14,
    borderRadius: 16,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.06)",
    gap: 10,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sumLabel: {
    color: "#6b7280",
    fontWeight: "700",
  },
  sumValue: {
    color: "#111827",
    fontWeight: "900",
  },
  payBtn: {
    marginTop: 16,
    backgroundColor: "#111827",
    padding: 15,
    borderRadius: 16,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  payText: {
    color: "#fff",
    fontWeight: "900",
  },
  small: {
    marginTop: 12,
    color: "#6b7280",
    fontSize: 12,
  },
});