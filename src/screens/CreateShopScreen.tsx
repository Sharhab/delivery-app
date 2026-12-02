import { View, Text, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'CreateShop'
>;

export default function CreateShopScreen({ route }: Props) {
  const { category } = route.params;

  return (
    <View style={styles.container}>
      <Text>Create a new {category}</Text>
      {/* Form comes next */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
});
