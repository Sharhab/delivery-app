export type Category = {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  colors: readonly [string, string];
};

export const categories: Category[] = [
  {
    id: 'restaurant',
    title: 'Restaurants',
    subtitle: 'Hot meals near you',
    icon: '🍔',
    colors: ['#ff9a9e', '#fad0c4'],
  },
  {
    id: 'icecream',
    title: 'Ice Cream',
    subtitle: 'Cold & sweet',
    icon: '🍦',
    colors: ['#a1c4fd', '#c2e9fb'],
  },
{
  id: 'rider',
  title: 'Rider',
  subtitle: 'Request delivery service',
  icon: '🚴',
  colors: ['#0f172a', '#1e293b'],
},
];
