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

export default function CheckoutScreen({ navigation }: any) {
  const { lines, total, shopIdInCart } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = useMemo(() => (
    !!shopIdInCart &&
    lines.length > 0 &&
    customerName.trim().length >= 2 &&
    customerPhone.replace(/\\D/g, "").length >= 10 &&
    /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email.trim()) &&
    address.trim().length >= 5 &&
    total > 0
  ), [shopIdInCart, lines.length, customerName, customerPhone, email, address, total]);

  function continueToPayment() {
    if (!shopIdInCart) {
      Alert.alert("Cart error", "No shop found in cart.");
      return;
    }
    if (!canSubmit) {
      Alert.alert("Missing details", "Enter your name, valid phone number, email and delivery address.");
      return;
    }

    setSubmitting(true);
    navigation.navigate("Paystack", {
      amount: total,
      email: email.trim(),
      shopId: shopIdInCart,
      address: address.trim(),
      note: [`Customer: ${customerName.trim()}`, note.trim()].filter(Boolean).join("\\n"),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
    });
    setSubmitting(false);
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.h1}>Delivery Details</Text>

      <Text style={styles.label}>Customer Name</Text>
      <TextInput value={customerName} onChangeText={setCustomerName} placeholder="Enter your full name" style={styles.input} autoCapitalize="words" />

      <Text style={styles.label}>Phone Number</Text>
      <TextInput value={customerPhone} onChangeText={setCustomerPhone} placeholder="08012345678" style={styles.input} keyboardType="phone-pad" />

      <Text style={styles.label}>Email for payment receipt</Text>
      <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" style={styles.input} keyboardType="email-address" autoCapitalize="none" />

      <Text style={styles.label}>Delivery Address</Text>
      <TextInput value={address} onChangeText={setAddress} placeholder="Enter delivery address" style={styles.input} />

      <Text style={styles.label}>Note (optional)</Text>
      <TextInput value={note} onChangeText={setNote} placeholder="Gate code, call on arrival, etc." style={[styles.input, styles.noteInput]} multiline />

      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.sumLabel}>Items</Text>
          <Text style={styles.sumValue}>{lines.length}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.sumLabel}>Total</Text>
          <Text style={styles.sumValue}>₦{total.toLocaleString("en-NG")}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.sumLabel}>Payment</Text>
          <Text style={styles.sumValue}>Paystack (secure online payment)</Text>
        </View>
      </View>

      <Pressable style={[styles.payBtn, { opacity: canSubmit && !submitting ? 1 : 0.5 }]} disabled={!canSubmit || submitting} onPress={continueToPayment}>
        <Text style={styles.payText}>{submitting ? "Opening payment..." : "Continue to Paystack"}</Text>
        <Text style={styles.payText}>₦{total.toLocaleString("en-NG")}</Text>
      </Pressable>

      <Text style={styles.small}>Your order is created only after Paystack confirms the payment with AW Delivery.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32, backgroundColor: "#f8fafc", flexGrow: 1 },
  h1: { fontSize: 22, fontWeight: "900", color: "#111827", marginBottom: 10 },
  label: { marginTop: 12, marginBottom: 6, fontWeight: "800", color: "#111827" },
  input: { minHeight: 48, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: "#fff", borderWidth: 1, borderColor: "rgba(0,0,0,0.08)" },
  noteInput: { minHeight: 90, textAlignVertical: "top" },
  summaryCard: { marginTop: 18, padding: 14, borderRadius: 16, backgroundColor: "#fff", borderWidth: 1, borderColor: "rgba(0,0,0,0.06)", gap: 10 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  sumLabel: { color: "#6b7280", fontWeight: "700" },
  sumValue: { color: "#111827", fontWeight: "900", flexShrink: 1, textAlign: "right" },
  payBtn: { marginTop: 16, backgroundColor: "#111827", padding: 15, borderRadius: 16, flexDirection: "row", justifyContent: "space-between", gap: 10 },
  payText: { color: "#fff", fontWeight: "900" },
  small: { marginTop: 12, color: "#6b7280", fontSize: 12 },
});
