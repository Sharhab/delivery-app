import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  Dimensions,
  TextInput,
  Platform,
  Animated,
  Easing,
  ScrollView,
  FlatList,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaskedView from '@react-native-masked-view/masked-view';

import type { RootStackParamList } from '../types/navigation';
import { categories as categoriesLocal } from '../data/categories';
import { api } from '../api/clients';
import { getServiceLocation, setServiceLocation, type ServiceLocation } from '../store/serviceLocation';
import { api } from '../api/clients';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const { width } = Dimensions.get('window');

const HERO_HEIGHT = 92;
const PAGE_PAD = 16;
const GAP = 12;
const MAX_FIT = 4;
const SCROLL_CARD_W = Math.min(135, Math.round(width * 0.34));
const CARD_H = 118;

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
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function GradientText({
  text,
  colors,
  style,
}: {
  text: string;
  colors: readonly [string, string, ...string[]];
  style: any;
}) {
  return (
    <MaskedView
      maskElement={
        <Text style={[style, { backgroundColor: 'transparent' }]}>{text}</Text>
      }
    >
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
        <Text style={[style, { opacity: 0 }]}>{text}</Text>
      </LinearGradient>
    </MaskedView>
  );
}

function CardShine() {
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(t, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.delay(900),
        Animated.timing(t, {
          toValue: 0,
          duration: 10,
          useNativeDriver: true,
        }),
      ])
    );

    loop.start();
    return () => loop.stop();
  }, [t]);

  const translateX = t.interpolate({
    inputRange: [0, 1],
    outputRange: [-60, 60],
  });

  const opacity = t.interpolate({
    inputRange: [0, 0.15, 1],
    outputRange: [0, 0.24, 0.08],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.cardShineStripe,
        { opacity, transform: [{ rotate: '20deg' }, { translateX }] },
      ]}
    />
  );
}

function AnimatedCategoryCard({
  item,
  index,
  onPress,
  cardWidth,
  isLast,
}: {
  item: any;
  index: number;
  onPress: () => void;
  cardWidth: number;
  isLast: boolean;
}) {
  const appear = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(appear, {
      toValue: 1,
      speed: 14,
      bounciness: 12,
      delay: 60 + index * 90,
      useNativeDriver: true,
    }).start();
  }, [appear, index]);

  const translateY = appear.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });

  return (
    <Animated.View
      style={[
        styles.cardWrapper,
        {
          width: cardWidth,
          marginRight: isLast ? 0 : GAP,
          opacity: appear,
          transform: [{ translateY }, { scale: appear }],
        },
      ]}
    >
      <Pressable
        style={({ pressed }) => [pressed && styles.pressedHard]}
        android_ripple={{ color: 'rgba(255,255,255,0.20)', borderless: false }}
        onPress={onPress}
      >
        <LinearGradient
          colors={item.colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}
        >
          <View style={styles.cardGlassEdge} />
          <View style={styles.cardOverlay} />
          <View style={styles.cardSparkle} />
          <CardShine />

          <View style={styles.cardContent}>
            <Text style={styles.icon}>{item.icon}</Text>
            <Text style={styles.title} numberOfLines={1}>
              {item.title}
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {item.subtitle}
            </Text>
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

function ReadyRiderCard() {
  const bob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );

    loop.start();
    return () => loop.stop();
  }, [bob]);

  const translateY = bob.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -6],
  });

  return (
    <LinearGradient
      colors={['#0ea5e9', '#6366f1', '#a855f7']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.promoCard}
    >
      <View style={styles.promoOverlay} />

      <View style={styles.promoRow}>
        <Animated.View style={{ transform: [{ translateY }] }}>
          <View style={styles.promoAvatar}>
            <Text style={styles.promoEmoji}>🛵</Text>
          </View>
        </Animated.View>

        <View style={styles.promoTextWrap}>
          <Text style={styles.promoTitle}>Rider ready for action</Text>
          <Text style={styles.promoSub}>
            Warm meals, cold ice cream, and boutique items — delivered with care.
          </Text>

          <View style={styles.promoPill}>
            <Text style={styles.promoPillText}>Order now • Fast & safe</Text>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}

export default function HomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [liveCategories, setLiveCategories] = useState<any[] | null>(null);
  const [serviceLocations, setServiceLocations] = useState<ServiceLocation[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<ServiceLocation | null>(null);
  const [locationLoading, setLocationLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [locations, saved] = await Promise.all([api.get<ServiceLocation[]>('/catalog/service-locations'), getServiceLocation()]);
        if (!active) return;
        const available = Array.isArray(locations) ? locations : [];
        setServiceLocations(available);
        const selected = available.find(x => x.tenantId === saved?.tenantId) || available.find(x => x.state.toLowerCase() === 'kaduna') || available[0] || null;
        if (selected) { setSelectedLocation(selected); await setServiceLocation(selected); }
      } catch (error) { console.log('SERVICE LOCATIONS LOAD FAILED', error); }
      finally { if (active) setLocationLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  const chooseServiceLocation = async (location: ServiceLocation) => {
    setSelectedLocation(location);
    await setServiceLocation(location);
  };

  useEffect(() => {
    let active = true;
    if (!selectedLocation?.tenantId) return;
    api.get<any[]>(`/catalog/categories?tenantId=${encodeURIComponent(selectedLocation.tenantId)}`)
      .then(items => {
        if (!active) return;
        const mapped = (Array.isArray(items) ? items : []).map(item => ({
          id: item.key,
          title: item.title,
          subtitle: item.subtitle || '',
          icon: item.icon || '🍽️',
          colors: Array.isArray(item.colors) && item.colors.length >= 2 ? item.colors : ['#111827', '#334155'],
        }));
        const rider = categoriesLocal.find(item => item.id === 'rider');
        if (rider && !mapped.some(item => item.id === 'rider')) mapped.push(rider);
        setLiveCategories(mapped.length ? mapped : categoriesLocal);
      })
      .catch(error => { console.log('TENANT CATEGORIES LOAD FAILED', error); if (active) setLiveCategories(categoriesLocal); });
    return () => { active = false; };
  }, [selectedLocation?.tenantId]);

  const handleCategoryPress = (item: any) => {
    const key = normalizeCategoryKey(item.id || item.key || item.title);

    if (key === 'rider') {
      navigation.navigate('RiderRequest');
      return;
    }

    navigation.navigate('ShopList', { category: key });
  };

  const sourceCategories = liveCategories ?? categoriesLocal;

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();

    if (!q) return sourceCategories;

    return sourceCategories.filter((c) =>
      `${c.title} ${c.subtitle}`.toLowerCase().includes(q)
    );
  }, [query, sourceCategories]);

  const count = filteredCategories.length;
  const fitAll = count > 0 && count <= MAX_FIT;

  const fitCardWidth = useMemo(() => {
    const rowCount = Math.max(1, count);
    const availableWidth = width - PAGE_PAD * 2;
    return Math.floor((availableWidth - GAP * (rowCount - 1)) / rowCount);
  }, [count]);

  return (
    <View style={styles.screen}>
      <StatusBar style="dark" />

      <View style={[styles.stickyHero, { paddingTop: insets.top + 12 }]}>
        <HeroSticky />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.page, { paddingTop: HERO_HEIGHT + insets.top + 14 }]}
      >
        <WelcomeBlock query={query} setQuery={setQuery} />

        <View style={styles.locationSelector}>
          <Text style={styles.locationEyebrow}>YOUR DELIVERY LOCATION</Text>
          <Text style={styles.locationTitle}>{locationLoading ? 'Loading service areas…' : selectedLocation ? selectedLocation.state + ' State' : 'Choose a service area'}</Text>
          <View style={styles.locationChoices}>
            {serviceLocations.map(location => (
              <Pressable key={location.tenantId} onPress={() => chooseServiceLocation(location)} style={[styles.locationChoice, selectedLocation?.tenantId === location.tenantId && styles.locationChoiceSelected]}>
                <Text style={[styles.locationChoiceText, selectedLocation?.tenantId === location.tenantId && styles.locationChoiceTextSelected]}>{location.state}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Categories</Text>
          <Text style={styles.sectionHint}>{fitAll ? 'All visible' : 'Swipe →'}</Text>
        </View>

        {fitAll ? (
          <View style={styles.categoriesRowFit}>
            {filteredCategories.map((item, index) => (
              <AnimatedCategoryCard
                key={item.id || item.key || item.title}
                item={item}
                index={index}
                cardWidth={fitCardWidth}
                isLast={index === filteredCategories.length - 1}
                onPress={() => handleCategoryPress(item)}
              />
            ))}
          </View>
        ) : (
          <FlatList
            key="home-categories-scroll"
            data={filteredCategories}
            horizontal
            keyExtractor={(item) => String(item.id || item.key || item.title)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesRowScroll}
            renderItem={({ item, index }) => (
              <AnimatedCategoryCard
                item={item}
                index={index}
                cardWidth={SCROLL_CARD_W}
                isLast={index === filteredCategories.length - 1}
                onPress={() => handleCategoryPress(item)}
              />
            )}
          />
        )}

        <View style={{ height: 14 }} />
        <ReadyRiderCard />

      </ScrollView>
    </View>
  );
}

function HeroSticky() {
  const pop = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const popLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pop, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.back(2.2)),
          useNativeDriver: true,
        }),
        Animated.timing(pop, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(260),
      ])
    );

    popLoop.start();

    const ringLoop = Animated.loop(
      Animated.timing(ring, {
        toValue: 1,
        duration: 2200,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    ringLoop.start();

    const sweepLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sweep, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.delay(1000),
        Animated.timing(sweep, {
          toValue: 0,
          duration: 10,
          useNativeDriver: true,
        }),
      ])
    );

    sweepLoop.start();

    return () => {
      popLoop.stop();
      ringLoop.stop();
      sweepLoop.stop();
    };
  }, [pop, ring, sweep]);

  const scale = pop.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] });
  const glowOpacity = pop.interpolate({
    inputRange: [0, 1],
    outputRange: [0.12, 0.34],
  });
  const rotate = ring.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const sweepX = sweep.interpolate({ inputRange: [0, 1], outputRange: [-18, 18] });
  const sweepOpacity = sweep.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0, 0.42, 0.14],
  });

  return (
    <LinearGradient
      colors={['rgba(255,255,255,0.94)', 'rgba(255,255,255,0.86)']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.heroCard}
    >
      <View style={styles.heroShadowLayer} />

      <View style={styles.heroContentRow}>
        <Animated.View style={{ transform: [{ scale }] }}>
          <View style={styles.heroLogoFrame}>
            <Image source={require('../../assets/icon.png')} style={styles.heroLogoImage} resizeMode="contain" accessibilityLabel="AW Delivery logo" />
            <Animated.View pointerEvents="none" style={[styles.heroGlow, { opacity: glowOpacity }]} />
          </View>
        </Animated.View>

        <View style={styles.heroTextWrap}>
          <View style={styles.heroBrandTopRow}>
            <GradientText
              text="AW"
              colors={['#b8860b', '#facc15', '#fff1a8']}
              style={styles.heroBrandTop}
            />
            <View style={{ width: 8 }} />
            <GradientText
              text="Delivery"
              colors={['#064e3b', '#047857', '#10b981']}
              style={styles.heroBrandTop}
            />
          </View>

          <GradientText
            text="Request • Buy • Deliver"
            colors={['#064e3b', '#047857', '#0f172a']}
            style={styles.heroBrandSub}
          />
        </View>
      </View>
    </LinearGradient>
  );
}

function WelcomeBlock({
  query,
  setQuery,
}: {
  query: string;
  setQuery: (v: string) => void;
}) {
  return (
    <View style={styles.belowHeroWrap}>
      <LinearGradient
        colors={['#fff7ed', '#eef2ff', '#fdf2f8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerBg}
      >
        <View style={styles.headerSparkle} />
        <View style={styles.glassCard}>
          <Text style={styles.welcome}>Welcome 👋</Text>

          <Text style={styles.description}>
            Fast delivery for meals, ice cream, and boutique items — from trusted vendors near you.
          </Text>

          <View style={styles.searchWrap}>
            <Text style={styles.searchIcon}>🔎</Text>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search categories..."
              placeholderTextColor="#9CA3AF"
              style={styles.searchInput}
              returnKeyType="search"
            />
            {!!query && (
              <Pressable onPress={() => setQuery('')} style={styles.clearBtn} hitSlop={10}>
                <Text style={styles.clearText}>✕</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.ctaRow}>
            <View style={styles.ctaPill}>
              <Text style={styles.ctaText}>Choose a category</Text>
            </View>
            <Text style={styles.ctaHint}>Then tap to explore →</Text>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  locationSelector: { marginTop: 8, marginBottom: 18, padding: 14, borderRadius: 18, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#e2e8f0' },
  locationEyebrow: { color: '#64748b', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  locationTitle: { color: '#0f172a', fontSize: 17, fontWeight: '900', marginTop: 4 },
  locationChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  locationChoice: { paddingHorizontal: 15, paddingVertical: 9, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1' },
  locationChoiceSelected: { backgroundColor: '#064e3b', borderColor: '#064e3b' },
  locationChoiceText: { color: '#334155', fontWeight: '800' },
  locationChoiceTextSelected: { color: '#fff' },
  page: { paddingHorizontal: PAGE_PAD, paddingBottom: 30 },
  pressedHard: { transform: [{ scale: 0.94 }] },
  stickyHero: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    paddingHorizontal: PAGE_PAD,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: 'rgba(255,255,255,0.86)',
  },
  heroCard: {
    borderRadius: 20,
    padding: 14,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    overflow: 'hidden',
  },
  heroShadowLayer: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.02)' },
  heroContentRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroLogoFrame: {
    width: 58,
    height: 58,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111827',
    elevation: 8,
    overflow: 'hidden',
  },
  heroLogoImage: { width: '100%', height: '100%' },
  heroGlow: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.30)',
    top: 6,
    right: 6,
  },
  heroRing: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 78,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  heroSweep: {
    position: 'absolute',
    top: -18,
    right: -26,
    width: 40,
    height: 110,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.40)',
  },
  heroTextWrap: { flex: 1 },
  heroBrandTopRow: { flexDirection: 'row', alignItems: 'center' },
  heroBrandTop: { fontSize: 26, fontWeight: '900', letterSpacing: 0.3 },
  heroBrandSub: { marginTop: 2, fontSize: 15, fontWeight: '900' },
  belowHeroWrap: { marginBottom: 12 },
  headerBg: { borderRadius: 22, padding: 14, overflow: 'hidden' },
  headerSparkle: {
    position: 'absolute',
    top: -30,
    right: -60,
    width: 180,
    height: 180,
    borderRadius: 180,
    backgroundColor: 'rgba(157, 147, 147, 0.34)',
    transform: [{ rotate: '20deg' }],
  },
  glassCard: {
    borderRadius: 18,
    padding: 16,
    backgroundColor: 'rgba(232, 190, 190, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.75)',
  },
  welcome: { marginTop: 2, fontSize: 18, fontWeight: '900', color: '#111' },
  description: { marginTop: 8, fontSize: 14, lineHeight: 21, color: '#374151' },
  searchWrap: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111',
    paddingVertical: Platform.OS === 'android' ? 0 : 10,
  },
  clearBtn: {
    marginLeft: 8,
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(17,24,39,0.08)',
  },
  clearText: { fontSize: 12, color: '#111', fontWeight: '900' },
  ctaRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  ctaPill: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(17,24,39,0.92)',
  },
  ctaText: { color: '#fff', fontWeight: '900', fontSize: 13 },
  ctaHint: { fontSize: 12, color: '#6b7280', fontWeight: '800' },
  sectionHeaderRow: {
    marginTop: 6,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#111' },
  sectionHint: { fontSize: 12, fontWeight: '800', color: '#6b7280' },
  categoriesRowFit: { flexDirection: 'row', alignItems: 'stretch' },
  categoriesRowScroll: { paddingRight: 16 },
  cardWrapper: { borderRadius: 18, overflow: 'hidden' },
  card: {
    height: CARD_H,
    borderRadius: 18,
    padding: 14,
    justifyContent: 'center',
    elevation: 8,
  },
  cardGlassEdge: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.14)',
    borderRadius: 18,
  },
  cardSparkle: {
    position: 'absolute',
    top: -24,
    left: -32,
    width: 120,
    height: 120,
    borderRadius: 120,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  cardShineStripe: {
    position: 'absolute',
    top: -34,
    right: -70,
    width: 130,
    height: 240,
    borderRadius: 34,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  cardContent: { flex: 1, justifyContent: 'center' },
  icon: {
    fontSize: 30,
    marginBottom: 6,
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '900',
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#fff',
    marginTop: 3,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  promoCard: {
    borderRadius: 18,
    padding: 20,
    minHeight: 180,
    marginTop: 18,
    overflow: 'hidden',
  },
  promoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.10)',
  },
  promoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
  },
  promoAvatar: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  promoEmoji: { fontSize: 34 },
  promoTextWrap: { flex: 1 },
  promoTitle: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 16,
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  promoSub: {
    marginTop: 4,
    color: 'rgba(255,255,255,0.92)',
    fontWeight: '700',
    fontSize: 12,
    lineHeight: 18,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  promoPill: {
    marginTop: 10,
    alignSelf: 'flex-start',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.28)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  promoPillText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 12,
  },
});