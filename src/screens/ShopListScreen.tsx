import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../types/navigation';
import { api, toPublicImageUrl } from '../api/clients';
import { getServiceLocation } from '../store/serviceLocation';

type Props = NativeStackScreenProps<RootStackParamList, 'ShopList'>;

type Shop = {
  _id: string;
  categoryKey: string;
  name: string;
  description: string;
  popularFoods?: string[];
  isOpen: boolean;
  logoUrl?: string;
  location?: {
    address?: string;
    lat?: number;
    lng?: number;
  };
};

function normalizeCategoryKey(value: unknown) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/\s+/g, '_')
    .replace(/-/g, '_')
    .replace(/icecream/g, 'ice_cream')
    .replace(/ice_cream_shop/g, 'ice_cream')
    .replace(/ice_cream_shops/g, 'ice_cream')
    .replace(/ice_creams/g, 'ice_cream')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function makeCategoryLabel(value: unknown) {
  return String(value || '')
    .trim()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function uniqueShops(items: Shop[]) {
  const map = new Map<string, Shop>();

  for (const item of items) {
    if (item?._id) map.set(item._id, item);
  }

  return Array.from(map.values());
}

export default function ShopListScreen({ route, navigation }: Props) {
  const { category } = route.params;

  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const normalizedCategory = useMemo(() => {
    return normalizeCategoryKey(category);
  }, [category]);

  const categoryLabel = useMemo(() => {
    return makeCategoryLabel(normalizedCategory || category);
  }, [category, normalizedCategory]);

  useEffect(() => {
    let mounted = true;

    async function loadShops() {
      try {
        setLoading(true);
        setErrorMsg('');

        const location = await getServiceLocation();
        if (!location?.tenantId) throw new Error('Please select a service location on the home screen first.');
        const primaryPath = `/catalog/shops?tenantId=${encodeURIComponent(location.tenantId)}&category=${encodeURIComponent(normalizedCategory)}`;

        console.log('SHOP CATEGORY RAW =>', category);
        console.log('SHOP CATEGORY NORMALIZED =>', normalizedCategory);
        console.log('SHOP REQUEST PATH =>', primaryPath);

        let data = await api.get<Shop[]>(primaryPath);
        let list = Array.isArray(data) ? data : [];

        if (list.length === 0 && normalizedCategory === 'ice_cream') {
          console.log('ICE CREAM PRIMARY EMPTY, TRYING ALL SHOPS FALLBACK');

          const allData = await api.get<Shop[]>(`/catalog/shops?tenantId=${encodeURIComponent((await getServiceLocation())?.tenantId || '')}`);
          const allShops = Array.isArray(allData) ? allData : [];

          list = allShops.filter((shop) => {
            return normalizeCategoryKey(shop.categoryKey) === 'ice_cream';
          });
        }

        if (mounted) {
          setShops(uniqueShops(list));
        }
      } catch (error: any) {
        console.log('FAILED TO LOAD SHOPS =>', error);

        if (mounted) {
          setShops([]);
          setErrorMsg(error?.message || 'Failed to load shops');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadShops();

    return () => {
      mounted = false;
    };
  }, [category, normalizedCategory]);

  if (loading) {
    return (
      <View style={styles.center}>
        <View style={styles.loaderGlow}>
          <ActivityIndicator size="large" color="#ffffff" />
        </View>

        <Text style={styles.loadingTitle}>Finding shops</Text>
        <Text style={styles.sub}>Loading premium shop picks...</Text>
      </View>
    );
  }

  if (errorMsg) {
    return (
      <View style={styles.empty}>
        <View style={styles.emptyIconWrap}>
          <Text style={styles.emptyIcon}>⚠️</Text>
        </View>

        <Text style={styles.errorTitle}>Request Error</Text>
        <Text style={styles.errorText}>{errorMsg}</Text>
        <Text style={styles.debugText}>Raw category: {String(category || '')}</Text>
        <Text style={styles.debugText}>Category key: {normalizedCategory || 'none'}</Text>
      </View>
    );
  }

  if (shops.length === 0) {
    return (
      <View style={styles.empty}>
        <View style={styles.emptyIconWrap}>
          <Text style={styles.emptyIcon}>🏪</Text>
        </View>

        <Text style={styles.emptyTitle}>No shop yet</Text>
        <Text style={styles.emptySub}>
          No open shop found in this category. Check that the shop is OPEN in admin.
        </Text>
        <Text style={styles.debugText}>Raw category: {String(category || '')}</Text>
        <Text style={styles.debugText}>Category key: {normalizedCategory || 'none'}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={shops}
        keyExtractor={(item) => item._id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <LinearGradient
              colors={['#0b0f19', '#111827', '#1f2937']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroCard}
            >
              <View style={styles.heroTopRow}>
                <View style={styles.heroChip}>
                  <Text style={styles.heroChipText}>Category</Text>
                </View>

                <View style={styles.heroChipDark}>
                  <Text style={styles.heroChipText}>{shops.length} shops</Text>
                </View>
              </View>

              <Text style={styles.heroTitle}>{categoryLabel || 'Shops'}</Text>
              <Text style={styles.heroSub}>
                Discover premium shops, food spots, ice cream vendors, and quality places to order from.
              </Text>
            </LinearGradient>

            <LinearGradient
              colors={['rgba(255,255,255,0.96)', 'rgba(255,255,255,0.90)']}
              style={styles.infoCard}
            >
              <Text style={styles.infoTitle}>Choose a shop</Text>
              <Text style={styles.infoText}>
                Select the restaurant you want to buy from, then request a rider directly. Tell the rider what to purchase and where to deliver it.
              </Text>
            </LinearGradient>
          </View>
        }
        renderItem={({ item, index }) => {
          const shopImage = toPublicImageUrl(item.logoUrl);
          const featured = index < 2;

          return (
            <View style={styles.cardShell}>
              <LinearGradient
                colors={['rgba(255,255,255,0.98)', 'rgba(248,250,252,0.94)']}
                style={styles.card}
              >
                <View style={styles.imageWrap}>
                  {shopImage ? (
                    <Image
                      source={{ uri: shopImage }}
                      style={styles.coverImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <LinearGradient
                      colors={['#0f172a', '#1e293b', '#334155']}
                      style={styles.coverFallback}
                    >
                      <Text style={styles.coverFallbackEmoji}>🏪</Text>
                    </LinearGradient>
                  )}

                  <LinearGradient
                    colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.20)', 'rgba(0,0,0,0.62)']}
                    style={styles.imageOverlay}
                  />

                  <View style={styles.imageBadgeRow}>
                    {featured ? (
                      <View style={styles.featuredBadge}>
                        <Text style={styles.featuredBadgeText}>Featured</Text>
                      </View>
                    ) : (
                      <View />
                    )}

                    <View
                      style={[
                        styles.statusBadge,
                        item.isOpen ? styles.badgeOpen : styles.badgeClosed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          item.isOpen ? styles.statusOpenText : styles.statusClosedText,
                        ]}
                      >
                        {item.isOpen ? 'Open' : 'Closed'}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.titleRow}>
                    <Text style={styles.name} numberOfLines={1}>
                      {item.name}
                    </Text>
                  </View>

                  {!!item.description && (
                    <Text style={styles.desc} numberOfLines={2}>
                      {item.description}
                    </Text>
                  )}

                  {!!item.popularFoods?.length && (
                    <View style={styles.foodExamplesWrap}>
                      <Text style={styles.foodExamplesTitle}>Popular food examples</Text>
                      <View style={styles.foodExamplesList}>
                        {item.popularFoods.slice(0, 20).map((food, foodIndex) => (
                          <View key={`${item._id}-food-${foodIndex}`} style={styles.foodExampleChip}>
                            <Text style={styles.foodExampleText}>{food}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}

                  <View style={styles.metaRow}>
                    {!!item.location?.address && (
                      <Text style={styles.address} numberOfLines={1}>
                        📍 {item.location.address}
                      </Text>
                    )}

                    <Text style={styles.shopCategory}>
                      {String(item.categoryKey || '').replace(/_/g, ' ')}
                    </Text>
                  </View>

                  <View style={styles.bottomRow}>
                    <View style={styles.miniMeta}>
                      <View
                        style={[
                          styles.miniDot,
                          { backgroundColor: item.isOpen ? '#10b981' : '#ef4444' },
                        ]}
                      />
                      <Text style={styles.miniMetaText}>
                        {item.isOpen ? 'Ready to take orders' : 'Currently unavailable'}
                      </Text>
                    </View>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={item.isOpen ? `Request a rider from ${item.name}` : `${item.name} is closed`}
                      disabled={!item.isOpen}
                      style={({ pressed }) => [
                        styles.requestRiderBtn,
                        !item.isOpen ? styles.requestButtonDisabled : null,
                        pressed ? styles.requestButtonPressed : null,
                      ]}
                      onPress={() => {
                        const lat = Number(item.location?.lat);
                        const lng = Number(item.location?.lng);
                        if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
                          Alert.alert('Location unavailable', 'This shop has not configured a valid pickup GPS location yet. Please choose another shop.');
                          return;
                        }
                        navigation.navigate('RestaurantRequest', {
                          shop: {
                            _id: item._id,
                            name: item.name,
                            description: item.description,
                            categoryKey: item.categoryKey,
                            location: { address: item.location?.address, lat, lng },
                          },
                        });
                      }}
                    >
                      <Text style={styles.requestRiderText}>{item.isOpen ? "Request Rider" : "Closed"}</Text>
                    </Pressable>
                  </View>
                </View>
              </LinearGradient>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0b1220' },
  listContent: { padding: 16, paddingBottom: 28 },
  headerWrap: { marginBottom: 16 },
  heroCard: {
    borderRadius: 28,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroChip: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.20)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  heroChipDark: {
    backgroundColor: 'rgba(17,24,39,0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  heroChipText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  heroTitle: {
    marginTop: 18,
    fontSize: 28,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 0.2,
    textTransform: 'capitalize',
  },
  heroSub: {
    marginTop: 8,
    color: 'rgba(255,255,255,0.84)',
    lineHeight: 20,
    fontSize: 14,
  },
  infoCard: {
    marginTop: 14,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
  infoTitle: { fontSize: 18, fontWeight: '900', color: '#111827' },
  infoText: { marginTop: 6, color: '#475569', lineHeight: 20, fontSize: 13 },
  cardShell: {
    marginBottom: 18,
    borderRadius: 26,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  cardPressed: { transform: [{ scale: 0.99 }] },
  card: {
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  imageWrap: { position: 'relative' },
  coverImage: { width: '100%', height: 210, backgroundColor: '#ececec' },
  coverFallback: {
    width: '100%',
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverFallbackEmoji: { fontSize: 44 },
  imageOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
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
  featuredBadge: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  featuredBadgeText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  cardBody: { padding: 16 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    flex: 1,
    fontSize: 20,
    fontWeight: '900',
    color: '#0f172a',
  },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  badgeOpen: { backgroundColor: 'rgba(16,185,129,0.16)' },
  badgeClosed: { backgroundColor: 'rgba(239,68,68,0.14)' },
  statusText: { fontSize: 11, fontWeight: '900' },
  statusOpenText: { color: '#059669' },
  statusClosedText: { color: '#dc2626' },
  desc: { marginTop: 8, color: '#64748b', lineHeight: 20, fontSize: 13 },
  foodExamplesWrap: { marginTop: 12, padding: 12, borderRadius: 16, backgroundColor: "#f1f5f9" },
  foodExamplesTitle: { fontSize: 12, fontWeight: "900", color: "#334155", marginBottom: 8 },
  foodExamplesList: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  foodExampleChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: "#fff", borderWidth: 1, borderColor: "#e2e8f0" },
  foodExampleText: { fontSize: 12, fontWeight: "700", color: "#0f172a" },
  metaRow: { marginTop: 10, gap: 6 },
  address: { color: '#475569', fontSize: 12 },
  shopCategory: {
    fontSize: 12,
    color: '#64748b',
    textTransform: 'capitalize',
  },
  bottomRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  miniMeta: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  miniDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    marginRight: 8,
  },
  miniMetaText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '700',
  },
  requestRiderBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: '#047857',
    alignItems: 'center',
    justifyContent: 'center',
  },
  requestButtonDisabled: {
    backgroundColor: '#94a3b8',
    opacity: 0.7,
  },
  requestButtonPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
  requestRiderText: { color: '#fff', fontSize: 13, fontWeight: '900' },
  viewMenuBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 14,
  },
  viewMenuText: { color: '#fff', fontSize: 13, fontWeight: '900' },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#0b1220',
  },
  emptyIconWrap: {
    width: 76,
    height: 76,
    borderRadius: 999,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyIcon: { fontSize: 32 },
  emptyTitle: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: '900',
    color: '#fff',
  },
  emptySub: {
    marginTop: 6,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
  },
  errorTitle: { fontSize: 18, fontWeight: '900', color: '#fff' },
  errorText: {
    marginTop: 8,
    color: '#cbd5e1',
    textAlign: 'center',
    lineHeight: 20,
  },
  debugText: {
    marginTop: 8,
    color: '#64748b',
    textAlign: 'center',
    fontSize: 12,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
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
  loadingTitle: { color: '#fff', fontSize: 18, fontWeight: '900' },
  sub: {
    marginTop: 8,
    color: '#94a3b8',
    textAlign: 'center',
  },
});