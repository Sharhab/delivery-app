export type LocationPoint = {
  latitude: number;
  longitude: number;
  address: string;
};

export type RiderPayload = {
  bike?: {
    _id: string;
    name: string;
    description?: string;
    imageUrl?: string;
    baseFare: number;
    pricePerKm: number;
  };

  pickup: LocationPoint;
  dropoff: LocationPoint;
  distanceKm?: number;
  amount: number;
  phone?: string;
};

export type RestaurantOrderPayload = { shopId: string; customerName: string; customerPhone: string; pickup: LocationPoint; dropoff: LocationPoint; bikeId: string; distanceKm: number; quoteToken: string; };

export type RootStackParamList = {
  Home: undefined;

  ShopList: {
    category: string;
    title?: string;
  };

  CreateShop: {
    category: string;
  };

  Menu: {
    shopId: string;
    shopName?: string;
    shopAddress?: string;
    category?: string;
  };

  Cart:
    | {
        shopId?: string;
      }
    | undefined;

  Checkout:
    | {
        shopId?: string;
        amount?: number;
        email?: string;
        address?: string;
        note?: string;
        _rider?: RiderPayload;
      }
    | undefined;

  Paystack: {
    amount: number;
    email: string;
    shopId?: string;
    address?: string;
    note?: string;
    _rider?: RiderPayload;
    _restaurant?: RestaurantOrderPayload;
    customerName?: string;
    customerPhone?: string;
  };

  Tracking: {
    orderId: string;
    shopId?: string;
    paystackRef?: string;
    trackingToken: string;
  };

  RestaurantRequest: { shop: { _id: string; name: string; description?: string; categoryKey: string; location: { address?: string; lat: number; lng: number } } };

  RiderRequest:
    | {
        category?: string;
        title?: string;
      }
    | undefined;

  RiderTracking: {
    orderId: string;
    trackingToken: string;
    pickup: LocationPoint;
    dropoff: LocationPoint;
    amount: number;
    paystackRef?: string;
  };
};

