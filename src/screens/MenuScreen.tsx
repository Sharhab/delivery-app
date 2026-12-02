import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation';
import { api, toPublicImageUrl } from '../api/clients';
import { useCart } from '../store/cart';

type Props = NativeStackScreenProps<RootStackParamList, 'Menu'>;

type MenuItem = {
  _id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
};

type Shop = {
  _id: string;
  name: string;
  description: string;
  logoUrl?: string;
};

type MenuResponse = {
  shop: Shop;
  menu: MenuItem[];
};

export default function MenuScreen({ route, navigation }: Props) {
  const { shopId } = route.params;
  const { addItem, total, shopIdInCart } = useCart();

  const [shop, setShop] = useState<Shop | null>(null);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        setLoading(true);
        const data = await api.get<MenuResponse>(`/catalog/shops/${shopId}/menu`);
        if (!mounted) return;
        setShop(data.shop);
        setMenu(data.menu || []);
      } catch (e) {
        if (!mounted) return;
        setShop(null);
        setMenu([]);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [shopId]);

  const availableCount = useMemo(
    () => menu.filter((item) => item.isAvailable).length,
    [menu]
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <View style={styles.loaderGlow}>
          <ActivityIndicator size="large" color="#ffffff" />
        </View>
        <Text style={styles.loadingTitle}>Preparing your menu</Text>
        <Text style={styles.sub}>Loading delicious picks...</Text>
      </View>
    );
  }

  if (!shop) {
    return (
      <View style={styles.center}>
        <View style={styles.emptyIconWrap}>
          <Text style={styles.emptyIcon}>🍽️</Text>
        </View>
        <Text style={styles.notFoundTitle}>Shop not found.</Text>
        <Text style={styles.sub}>We could not load this restaurant menu.</Text>
      </View>
    );
  }

  const shopImage = toPublicImageUrl(shop.logoUrl);

  return (
    <View style={styles.container}>
      <FlatList
        data={menu}
        keyExtractor={(i) => i._id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <View style={styles.heroShell}>
              {shopImage ? (
                <Image
                  source={{ uri: shopImage }}
                  style={styles.shopHero}
                  resizeMode="cover"
                />
              ) : (
                <LinearGradient
                  colors={['#0f172a', '#111827', '#1f2937']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.shopHeroFallback}
                >
                  <Text style={styles.shopHeroEmoji}>🍽️</Text>
                </LinearGradient>
              )}

              <LinearGradient
                colors={['rgba(0,0,0,0.00)', 'rgba(0,0,0,0.18)', 'rgba(0,0,0,0.72)']}
                style={styles.heroOverlay}
              >
                <View style={styles.heroTopRow}>
                  <View style={styles.heroChip}>
                    <Text style={styles.heroChipText}>Restaurant</Text>
                  </View>
                  <View style={styles.heroChipDark}>
                    <Text style={styles.heroChipText}>{availableCount} items ready</Text>
                  </View>
                </View>

                <View style={styles.heroBottom}>
                  <Text style={styles.shopName}>{shop.name}</Text>
                  {!!shop.description && (
                    <Text style={styles.shopDesc} numberOfLines={2}>
                      {shop.description}
                    </Text>
                  )}
                </View>
              </LinearGradient>
            </View>

            <LinearGradient
              colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.88)']}
              style={styles.infoCard}
            >
              <View style={styles.infoPill}>
                <Text style={styles.infoPillLabel}>Menu</Text>
              </View>

              <Text style={styles.infoTitle}>Choose something tasty</Text>
              <Text style={styles.infoText}>
                Premium restaurant-style cards with clear images, pricing, and quick add
                to cart.
              </Text>
            </LinearGradient>
          </View>
        }
        renderItem={({ item, index }) => {
          const itemImage = toPublicImageUrl(item.imageUrl);
          const showPopular = index < 2 && item.isAvailable;

          return (
            <View style={[styles.cardShell, !item.isAvailable && styles.cardShellDisabled]}>
              <LinearGradient
                colors={['rgba(255,255,255,0.98)', 'rgba(248,250,252,0.94)']}
                style={styles.card}
              >
                <View style={styles.imageWrap}>
                  {itemImage ? (
                    <Image
                      source={{ uri: itemImage }}
                      style={styles.cardImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <LinearGradient
                      colors={['#0f172a', '#1e293b', '#334155']}
                      style={styles.cardImageFallback}
                    >
                      <Text style={styles.itemImageFallbackEmoji}>🍔</Text>
                    </LinearGradient>
                  )}

                  <LinearGradient
                    colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.62)']}
                    style={styles.imageOverlay}
                  />

                  <View style={styles.imageBadgeRow}>
                    {showPopular ? (
                      <View style={styles.popularBadge}>
                        <Text style={styles.popularBadgeText}>Popular</Text>
                      </View>
                    ) : (
                      <View />
                    )}

                    {!item.isAvailable ? (
                      <View style={styles.unavailableBadge}>
                        <Text style={styles.unavailableBadgeText}>Unavailable</Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                <View style={styles.cardContent}>
                  <View style={styles.titlePriceRow}>
                    <Text style={styles.itemName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.itemPrice}>₦{item.price.toLocaleString()}</Text>
                  </View>

                  {!!item.description && (
                    <Text style={styles.itemDesc} numberOfLines={2}>
                      {item.description}
                    </Text>
                  )}

                  <View style={styles.cardFooter}>
                    <View style={styles.miniMeta}>
                      <View style={styles.miniDot} />
                      <Text style={styles.miniMetaText}>
                        {item.isAvailable ? 'Freshly available' : 'Temporarily closed'}
                      </Text>
                    </View>

                    <Pressable
                      style={({ pressed }) => [
                        styles.addBtnWrap,
                        pressed && item.isAvailable ? styles.addBtnWrapPressed : null,
                        !item.isAvailable && styles.addBtnWrapDisabled,
                      ]}
                      onPress={() =>
                        addItem(shop._id, {
                          id: item._id,
                          name: item.name,
                          price: item.price,
                          imageUrl: item.imageUrl,
                        } as any)
                      }
                      disabled={!item.isAvailable}
                    >
                      <LinearGradient
                        colors={
                          item.isAvailable
                            ? ['#111827', '#0f172a', '#000000']
                            : ['#9ca3af', '#9ca3af']
                        }
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.addBtn}
                      >
                        <Text style={styles.addBtnText}>
                          {item.isAvailable ? 'Add to Cart' : 'Closed'}
                        </Text>
                      </LinearGradient>
                    </Pressable>
                  </View>
                </View>
              </LinearGradient>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.centerBox}>
            <View style={styles.emptyIconWrap}>
              <Text style={styles.emptyIcon}>📋</Text>
            </View>
            <Text style={styles.emptyTitle}>No menu items yet</Text>
            <Text style={styles.sub}>This shop has not added menu items.</Text>
          </View>
        }
      />

      <View style={styles.cartBarOuter}>
        <Pressable
          style={({ pressed }) => [
            styles.cartBarPressable,
            { opacity: total > 0 ? 1 : 0.75 },
            pressed && total > 0 ? styles.cartBarPressed : null,
          ]}
          onPress={() => navigation.navigate('Cart')}
          disabled={total <= 0}
        >
          <LinearGradient
            colors={['#0b0b0f', '#111827', '#1f2937']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cartBar}
          >
            <View>
              <Text style={styles.cartBarLabel}>
                {shopIdInCart && shopIdInCart !== shop._id
                  ? 'Cart has another shop'
                  : 'View Cart'}
              </Text>
              <Text style={styles.cartBarSub}>Ready for checkout</Text>
            </View>

            <View style={styles.cartAmountWrap}>
              <Text style={styles.cartAmount}>₦{total.toLocaleString()}</Text>
            </View>
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1220',
  },

  listContent: {
    padding: 16,
    paddingBottom: 128,
  },

  headerWrap: {
    marginBottom: 16,
  },

  heroShell: {
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#111827',
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },

  shopHero: {
    width: '100%',
    height: 260,
    backgroundColor: '#1f2937',
  },

  shopHeroFallback: {
    width: '100%',
    height: 260,
    alignItems: 'center',
    justifyContent: 'center',
  },

  shopHeroEmoji: {
    fontSize: 58,
  },

  heroOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    padding: 16,
    justifyContent: 'space-between',
  },

  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  heroChip: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },

  heroChipDark: {
    backgroundColor: 'rgba(17,24,39,0.56)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },

  heroChipText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 12,
  },

  heroBottom: {
    marginTop: 24,
  },

  shopName: {
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 0.2,
  },

  shopDesc: {
    marginTop: 8,
    color: 'rgba(255,255,255,0.88)',
    lineHeight: 20,
    fontSize: 14,
  },

  infoCard: {
    marginTop: 14,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.9)',
  },

  infoPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#ecfeff',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },

  infoPillLabel: {
    color: '#0f766e',
    fontWeight: '800',
    fontSize: 11,
  },

  infoTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#111827',
  },

  infoText: {
    marginTop: 6,
    color: '#475569',
    lineHeight: 20,
    fontSize: 13,
  },

  cardShell: {
    marginBottom: 18,
    borderRadius: 26,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },

  cardShellDisabled: {
    opacity: 0.82,
  },

  card: {
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },

  imageWrap: {
    position: 'relative',
  },

  cardImage: {
    width: '100%',
    height: 210,
    backgroundColor: '#e5e7eb',
  },

  cardImageFallback: {
    width: '100%',
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
  },

  itemImageFallbackEmoji: {
    fontSize: 40,
  },

  imageOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    top: 0,
  },

  imageBadgeRow: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  popularBadge: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },

  popularBadgeText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 11,
  },

  unavailableBadge: {
    backgroundColor: 'rgba(17,17,17,0.88)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },

  unavailableBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '900',
  },

  cardContent: {
    padding: 16,
  },

  titlePriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },

  itemName: {
    flex: 1,
    fontWeight: '900',
    fontSize: 18,
    color: '#0f172a',
  },

  itemPrice: {
    fontWeight: '900',
    color: '#059669',
    fontSize: 17,
  },

  itemDesc: {
    marginTop: 8,
    color: '#64748b',
    fontSize: 13,
    lineHeight: 20,
  },

  cardFooter: {
    marginTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },

  miniMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  miniDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#10b981',
    marginRight: 8,
  },

  miniMetaText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '700',
  },

  addBtnWrap: {
    borderRadius: 14,
    overflow: 'hidden',
  },

  addBtnWrapPressed: {
    transform: [{ scale: 0.98 }],
  },

  addBtnWrapDisabled: {
    opacity: 0.9,
  },

  addBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 14,
  },

  addBtnText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 13,
  },

  cartBarOuter: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
  },

  cartBarPressable: {
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },

  cartBarPressed: {
    transform: [{ scale: 0.99 }],
  },

  cartBar: {
    paddingVertical: 16,
    paddingHorizontal: 18,
    borderRadius: 22,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  cartBarLabel: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 16,
  },

  cartBarSub: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.72)',
    fontSize: 12,
    fontWeight: '600',
  },

  cartAmountWrap: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },

  cartAmount: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 15,
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#0b1220',
  },

  loaderGlow: {
    width: 74,
    height: 74,
    borderRadius: 999,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },

  loadingTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
  },

  centerBox: {
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyIconWrap: {
    width: 74,
    height: 74,
    borderRadius: 999,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  emptyIcon: {
    fontSize: 30,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#fff',
  },

  sub: {
    marginTop: 8,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
  },

  notFoundTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#fff',
  },
});