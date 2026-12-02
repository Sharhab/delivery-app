import React, { createContext, useContext, useMemo, useState } from 'react';

export type RiderOrder = {
  id: string;
  type: 'rider';
  createdAt: number;
  amount: number;
  paystackRef?: string;
  pickup: { latitude: number; longitude: number; address: string };
  dropoff: { latitude: number; longitude: number; address: string };
  status: 'assigning' | 'to_pickup' | 'to_dropoff' | 'delivered';
};

export type ShopOrder = {
  id: string;
  type: 'shop';
  createdAt: number;
  amount: number;
  paystackRef?: string;
  shopId: string;
  status: 'preparing' | 'picked' | 'delivering' | 'delivered';
};

type OrderState = {
  orders: Array<RiderOrder | ShopOrder>;
  addOrder: (o: RiderOrder | ShopOrder) => void;
  getOrder: (id: string) => RiderOrder | ShopOrder | undefined;
};

const OrdersContext = createContext<OrderState | null>(null);

export function OrdersProvider({ children }: { children: React.ReactNode }) {
  const [orders, setOrders] = useState<Array<RiderOrder | ShopOrder>>([]);

  const addOrder = (o: RiderOrder | ShopOrder) => {
    setOrders((prev) => [o, ...prev]);
  };

  const getOrder = (id: string) => orders.find((o) => o.id === id);

  const value = useMemo(() => ({ orders, addOrder, getOrder }), [orders]);

  return <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>;
}

export function useOrders() {
  const ctx = useContext(OrdersContext);
  if (!ctx) throw new Error('useOrders must be used within OrdersProvider');
  return ctx;
}