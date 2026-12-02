export type MenuItem = {
  id: string;
  name: string;
  price: number;
  image?: string;
};

export type Shop = {
  id: string;
  category: 'restaurant' | 'icecream' | 'boutique';
  name: string;
  description: string;
  isOpen: boolean;
  menu: MenuItem[];
    logoUrl?: string;
  location?: {
    address: string;
    latitude: number;
    longitude: number;
  };
};

export const shops: Shop[] = [
  {
    id: 'rest_1',
    category: 'restaurant',
    name: 'Waziri Kitchen',
    description: 'Rice • Chicken • BBQ',
    isOpen: true,
    menu: [
      { id: 'm1', name: 'Jollof Rice + Chicken', price: 2500 },
      { id: 'm2', name: 'Fried Rice + Beef', price: 2800 },
      { id: 'm3', name: 'BBQ Chicken', price: 3200 },
    ],
  },
  {
    id: 'ice_1',
    category: 'icecream',
    name: 'ColdJoy Ice',
    description: 'Vanilla • Chocolate • Strawberry',
    isOpen: true,
    menu: [
      { id: 'i1', name: 'Vanilla Cup', price: 1200 },
      { id: 'i2', name: 'Chocolate Cup', price: 1300 },
      { id: 'i3', name: 'Mix 3 Scoops', price: 2000 },
    ],
  },
  {
    id: 'bout_1',
    category: 'boutique',
    name: 'Auta Boutique',
    description: 'T-Shirts • Caps • Sneakers',
    isOpen: true,
    menu: [
      { id: 'b1', name: 'Premium T-Shirt', price: 6500 },
      { id: 'b2', name: 'Classic Cap', price: 2500 },
      { id: 'b3', name: 'Sneakers', price: 18000 },
    ],
  },
];
