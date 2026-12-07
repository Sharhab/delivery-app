import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../types/navigation';

import HomeScreen from '../screens/HomeScreen';
import ShopListScreen from '../screens/ShopListScreen';
import RestaurantRequestScreen from '../screens/RestaurantRequestScreen';
import MenuScreen from '../screens/MenuScreen';
import CartScreen from '../screens/CartScreen';
import CheckoutScreen from '../screens/CheckoutScreen';
import TrackingScreen from '../screens/TrackingScreen';
import RiderRequestScreen from '../screens/RiderRequestScreen';
import RiderTrackingScreen from '../screens/RiderTrackingScreen';
import PaystackScreen from '../screens/PaystackScreen';

import { CartProvider } from '../store/cart';
import { OrdersProvider } from '../store/orders';
import { registerForPushNotificationsAsync } from '../utils/notifications';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  useEffect(() => {
    registerForPushNotificationsAsync().catch(() => {});
  }, []);

  return (
    <SafeAreaProvider>
      <CartProvider>
      <OrdersProvider>
        <NavigationContainer>
          <Stack.Navigator initialRouteName="Home">
            <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ShopList" component={ShopListScreen} options={{ title: 'Restaurants' }} />
            <Stack.Screen name="RestaurantRequest" component={RestaurantRequestScreen} options={{ title: 'Request from restaurant' }} />
            <Stack.Screen name="Menu" component={MenuScreen} options={{ title: 'Menu' }} />
            <Stack.Screen name="Cart" component={CartScreen} options={{ title: 'Cart' }} />
            <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ title: 'Checkout' }} />
            <Stack.Screen name="Paystack" component={PaystackScreen} options={{ title: 'Paystack Payment' }} />
            <Stack.Screen name="Tracking" component={TrackingScreen} options={{ title: 'Tracking' }} />
            <Stack.Screen name="RiderRequest" component={RiderRequestScreen} options={{ title: 'Request Rider' }} />
            <Stack.Screen name="RiderTracking" component={RiderTrackingScreen} options={{ title: 'Rider Tracking' }} />
          </Stack.Navigator>
        </NavigationContainer>
      </OrdersProvider>
      </CartProvider>
    </SafeAreaProvider>
  );
}