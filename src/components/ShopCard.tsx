import { View, Text, StyleSheet } from 'react-native';
import { Shop } from '../data/shop';

export default function ShopCard({ shop }: { shop: Shop }) {
  return (
    <View style={styles.card}>
      <Text style={styles.name}>{shop.name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    margin: 10,
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
  },
  name: { fontSize: 18, fontWeight: '500' },
});
