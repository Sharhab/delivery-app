import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  View,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { WebView } from "react-native-webview";

import type { RootStackParamList } from "../types/navigation";
import { useCart } from "../store/cart";
import { api } from "../api/clients";
import { getServiceLocation } from "../store/serviceLocation";

type Props = NativeStackScreenProps<
  RootStackParamList,
  "Paystack"
>;

const PAYSTACK_PUBLIC_KEY =
  "pk_live_d97ba1ae07226e254e05892c6c1e128b356b8eb7";

type PaystackMsg =
  | {
      status: "success";
      ref: string;
    }
  | {
      status: "cancel";
    };

type CreatedOrder = { _id?: string; id?: string; orderId?: string; trackingToken?: string; };

export default function PaystackScreen({
  route,
  navigation,
}: Props) {
  const params = route.params;

  const {
    amount,
    email,
    shopId,
    address,
    note,
    _rider,
    _restaurant,
    customerName,
    customerPhone,
  } = params;

  const { clear, lines } = useCart();

  const [processing, setProcessing] =
    useState(false);

  /*
   * Prevent duplicate WebView callbacks from creating
   * the same order twice.
   */
  const handledReference = useRef<string | null>(
    null
  );

  /*
   * Build the shop items from the cart.
   *
   * The backend will independently verify the real
   * menu prices from MongoDB.
   */
  const items = useMemo(
    () =>
      lines.map((line) => ({
        itemId: line.item.id,
        name: line.item.name,
        price: line.item.price,
        quantity: line.qty,
      })),
    [lines]
  );

  const safeAmount = Number(amount || 0);

  const safeEmail = String(
    email || "customer@email.com"
  ).trim();

  /*
   * Escape values before putting them into the inline
   * JavaScript string used by Paystack's checkout page.
   */
  const escapedEmail = safeEmail
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'");

  const paystackHTML = useMemo(() => {
    const amountKobo = Math.round(
      safeAmount * 100
    );

    return `
<!DOCTYPE html>
<html>
<head>
  <meta
    name="viewport"
    content="width=device-width, initial-scale=1.0"
  />

  <script src="https://js.paystack.co/v2/inline.js"></script>

  <style>
    html,
    body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: #ffffff;
      font-family: Arial, sans-serif;
    }

    body {
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .loading {
      text-align: center;
      color: #333333;
      font-size: 16px;
    }
  </style>
</head>

<body>
  <div class="loading">
    Opening secure payment...
  </div>

  <script>
    (function () {
      function sendMessage(message) {
        if (
          window.ReactNativeWebView &&
          window.ReactNativeWebView.postMessage
        ) {
          window.ReactNativeWebView.postMessage(
            JSON.stringify(message)
          );
        }
      }

      function startPayment() {
        try {
          if (
            typeof PaystackPop === "undefined" ||
            !PaystackPop.setup
          ) {
            sendMessage({
              status: "cancel",
              error: "Paystack failed to load"
            });
            return;
          }

          const handler = PaystackPop.setup({
            key: "${PAYSTACK_PUBLIC_KEY}",
            email: '${escapedEmail}',
            amount: ${amountKobo},
            currency: "NGN",

            callback: function (response) {
              sendMessage({
                status: "success",
                ref: response.reference
              });
            },

            onClose: function () {
              sendMessage({
                status: "cancel"
              });
            }
          });

          handler.openIframe();
        } catch (error) {
          sendMessage({
            status: "cancel",
            error:
              error && error.message
                ? error.message
                : "Unable to start payment"
          });
        }
      }

      if (
        document.readyState === "loading"
      ) {
        document.addEventListener(
          "DOMContentLoaded",
          startPayment
        );
      } else {
        startPayment();
      }
    })();
  </script>
</body>
</html>
`;
  }, [safeAmount, escapedEmail]);

  async function createRiderOrder(
    paystackRef: string
  ) {
    if (!_rider) {
      throw new Error(
        "Rider information is missing"
      );
    }

    /*
     * IMPORTANT:
     *
     * Do not send paymentStatus.
     * Do not send a fake shopId.
     *
     * The backend verifies the Paystack transaction
     * and calculates the final rider price itself.
     */
    const serviceLocation = await getServiceLocation();
    if (!serviceLocation?.tenantId) throw new Error("Please select a service location before paying.");
    const order = await api.post<CreatedOrder>(
      "/orders",
      {
        tenantId: serviceLocation.tenantId,
        type: "rider",

        items: [],

        paymentMethod: "paystack",

        paystackRef,

        phone: _rider.phone || "",

        address:
          address ||
          _rider.dropoff?.address ||
          "",

        note:
          note ||
          `Rider Request - ${
            _rider.bike?.name || "Bike"
          }`,

        rider: {
          bike: {
            _id: _rider.bike?._id,
          },

          pickup: {
            latitude:
              _rider.pickup.latitude,
            longitude:
              _rider.pickup.longitude,
            address:
              _rider.pickup.address,
          },

          dropoff: {
            latitude:
              _rider.dropoff.latitude,
            longitude:
              _rider.dropoff.longitude,
            address:
              _rider.dropoff.address,
          },

          phone: _rider.phone || "",
        },
      }
    );

    return order;
  }

  async function createRestaurantOrder(paystackRef: string) {
    if (!_restaurant) throw new Error("Restaurant delivery details are missing");
    const serviceLocation = await getServiceLocation();
    if (!serviceLocation?.tenantId) throw new Error("Please select a service location before paying.");
    return api.post<CreatedOrder>("/orders", {
      tenantId: serviceLocation.tenantId,
      type: "restaurant_delivery",
      shopId: _restaurant.shopId,
      customerName: _restaurant.customerName,
      customerPhone: _restaurant.customerPhone,
      deliveryAddress: _restaurant.dropoff.address,
      address: _restaurant.dropoff.address,
      dropoff: { latitude: _restaurant.dropoff.latitude, longitude: _restaurant.dropoff.longitude },
      bikeId: _restaurant.bikeId,
      quoteToken: _restaurant.quoteToken,
      note: note || "",
      paymentMethod: "paystack",
      paystackRef,
    });
  }

  async function createShopOrder(
    paystackRef: string
  ) {
    if (!shopId) {
      throw new Error(
        "Shop ID is missing"
      );
    }

    /*
     * The backend recalculates:
     * - menu prices
     * - quantities
     * - subtotal
     * - total
     *
     * We do not send paymentStatus.
     */
    const serviceLocation = await getServiceLocation();
    if (!serviceLocation?.tenantId) throw new Error("Please select a service location before paying.");
    const order = await api.post<CreatedOrder>(
      "/orders",
      {
        tenantId: serviceLocation.tenantId,
        type: "shop",

        shopId,

        items,

        paymentMethod: "paystack",

        paystackRef,

        customerName: customerName || "Customer",

        customerPhone: customerPhone || "",

        deliveryAddress: address || "",

        address: address || "",

        note: note || "",
      }
    );

    return order;
  }

  async function handleSuccess(
    paystackRef: string
  ) {
    if (!paystackRef) {
      Alert.alert(
        "Payment Error",
        "No Paystack reference was returned."
      );
      return;
    }

    /*
     * Ignore duplicate success callbacks.
     */
    if (
      handledReference.current ===
      paystackRef
    ) {
      return;
    }

    handledReference.current =
      paystackRef;

    setProcessing(true);

    try {
      if (_restaurant) {
        const order = await createRestaurantOrder(paystackRef);
        const orderId = order?._id || order?.id || order?.orderId;
        if (!orderId || !order.trackingToken) throw new Error("Order was created but private tracking details were not returned.");
        clear();
        navigation.replace("Tracking", { orderId, shopId: _restaurant.shopId, paystackRef, trackingToken: order.trackingToken });
        return;
      }
      if (_rider) {
        const order =
          await createRiderOrder(
            paystackRef
          );

        const orderId =
          order?._id ||
          order?.id ||
          order?.orderId;

        /*
         * Never fabricate a tracking/order ID.
         */
        if (!orderId || !order.trackingToken) {
          throw new Error(
            "Order was created but private tracking details were not returned."
          );
        }

        navigation.replace(
          "RiderTracking",
          {
            orderId,
            trackingToken: order.trackingToken,
            pickup: _rider.pickup,
            dropoff: _rider.dropoff,
            amount: safeAmount,
            paystackRef,
          }
        );

        return;
      }

      const order =
        await createShopOrder(
          paystackRef
        );

      const orderId =
        order?._id ||
        order?.id ||
        order?.orderId;

      /*
       * Never fabricate a tracking/order ID.
       */
      if (!orderId) {
        throw new Error(
          "Payment succeeded, but the server did not return an order ID."
        );
      }

      clear();
      if (!order.trackingToken) throw new Error("Order was created but private tracking details were not returned.");
      navigation.replace("Tracking", {
        orderId,
        shopId,
        paystackRef,
        trackingToken: order.trackingToken,
      });
    } catch (error: any) {
      console.log(
        "CREATE ORDER ERROR =>",
        error
      );

      /*
       * Payment may already have succeeded even if
       * order creation failed.
       *
       * Do NOT send the user to fake tracking.
       */
      Alert.alert(
        "Payment Received",
        `Your payment reference is ${paystackRef}.\n\nYour order could not be created automatically. Please keep this reference and contact AW Delivery support.`,
        [
          {
            text: "OK",
            onPress: () => {
              setProcessing(false);
            },
          },
        ]
      );
    }
  }

  function handleMessage(
    event: any
  ) {
    if (processing) {
      /*
       * We still allow the current success callback
       * to finish, but prevent repeated processing.
       */
    }

    try {
      const message =
        JSON.parse(
          event.nativeEvent.data
        ) as PaystackMsg & {
          error?: string;
        };

      if (
        message.status === "success"
      ) {
        void handleSuccess(
          message.ref
        );
        return;
      }

      if (
        message.status === "cancel"
      ) {
        setProcessing(false);

        Alert.alert(
          "Payment Cancelled",
          message.error ||
            "The payment was cancelled or could not be started."
        );
      }
    } catch (error) {
      console.log(
        "PAYSTACK MESSAGE ERROR =>",
        error
      );
    }
  }

  useEffect(() => {
    /*
     * Reset the duplicate guard when this screen
     * is newly mounted.
     */
    handledReference.current = null;
  }, []);

  return (
    <View style={styles.container}>
      {processing && (
        <View style={styles.processingOverlay}>
          <ActivityIndicator
            size="large"
          />

          <View
            style={
              styles.processingSpacer
            }
          />
        </View>
      )}

      <WebView
        source={{
          html: paystackHTML,
        }}
        originWhitelist={[
          "*",
        ]}
        javaScriptEnabled
        domStorageEnabled
        startInLoadingState
        onMessage={
          handleMessage
        }
        renderLoading={() => (
          <View
            style={
              styles.loadingContainer
            }
          >
            <ActivityIndicator
              size="large"
            />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },

  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff",
  },

  processingOverlay: {
    position: "absolute",
    zIndex: 10,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor:
      "rgba(255,255,255,0.85)",
  },

  processingSpacer: {
    height: 12,
  },
});

