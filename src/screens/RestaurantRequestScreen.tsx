import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList, LocationPoint } from "../types/navigation";
import { api } from "../api/clients";
import { getServiceLocation } from "../store/serviceLocation";
import { isAddressInState, serviceAreaMessage } from "../utils/serviceArea";
import LocationSearchInput from "../components/LocationSearchInput";

type Props = NativeStackScreenProps<RootStackParamList, "RestaurantRequest">;
type Bike = { _id: string; name: string; description?: string; baseFare: number; pricePerKm: number; isActive?: boolean };
type Point = { latitude: number; longitude: number };
const km = (a: Point, b: Point) => {
  const rad = (n: number) => n * Math.PI / 180;
  const x = Math.sin(rad(b.latitude-a.latitude)/2)**2 + Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(rad(b.longitude-a.longitude)/2)**2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1-x));
};

export default function RestaurantRequestScreen({ route, navigation }: Props) {
  const { shop } = route.params;
  const [bikes,setBikes] = useState<Bike[]>([]);
  const [bikeId,setBikeId] = useState("");
  const [loading,setLoading] = useState(true);
  const [dropoff,setDropoff] = useState<LocationPoint|null>(null);
  const [address,setAddress] = useState("");
  const [name,setName] = useState("");
  const [phone,setPhone] = useState("");
  const [email,setEmail] = useState("customer@email.com");
  const [instructions,setInstructions] = useState("");
  const [error,setError] = useState("");
  const [quoting,setQuoting] = useState(false);
  const [confirmedQuote,setConfirmedQuote] = useState<{ quoteToken: string; distanceKm: number; deliveryFee: number } | null>(null);

  useEffect(() => {
    let active=true;
    (async () => { const location = await getServiceLocation(); if (!location?.tenantId) throw new Error("Please select a service location first."); return api.get<Bike[]>(`/catalog/rider-bikes?tenantId=${encodeURIComponent(location.tenantId)}`); })().then(data => {
      if(!active)return;
      const available=Array.isArray(data)?data.filter(b=>b.isActive!==false):[];
      setBikes(available); if(available[0])setBikeId(available[0]._id);
    }).catch(e=>{if(active)setError(e?.message||"Unable to load delivery options.");})
      .finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[]);

  const pickup: LocationPoint = { latitude:Number(shop.location.lat), longitude:Number(shop.location.lng), address:shop.location.address||shop.name };
  const bike=bikes.find(b=>b._id===bikeId);
  const distance=useMemo(()=>dropoff?km(pickup,dropoff):0,[dropoff,shop.location.lat,shop.location.lng]);
  const estimatedFee=bike&&distance>0?Math.max(Number(bike.baseFare||0),Math.round(Number(bike.baseFare||0)+distance*Number(bike.pricePerKm||0))):0;
  const fee=confirmedQuote?.deliveryFee ?? estimatedFee;

  async function continuePayment(){
    if(!Number.isFinite(pickup.latitude)||!Number.isFinite(pickup.longitude)){Alert.alert("Restaurant GPS missing","This restaurant has not saved valid pickup coordinates.");return;}
    const serviceLocation = await getServiceLocation();
    if(!serviceLocation || !dropoff || !isAddressInState(dropoff.address, serviceLocation.state)){Alert.alert("Delivery location required",serviceAreaMessage(serviceLocation?.state || "Kaduna"));return;}
    if(name.trim().length<2||phone.replace(/\D/g,"").length<10){Alert.alert("Customer details required","Enter your full name and valid phone number.");return;}
    if(!bike||fee<=0){Alert.alert("Delivery unavailable","Choose an available delivery option.");return;}
    if (confirmedQuote) {
      navigation.navigate("Paystack",{amount:confirmedQuote.deliveryFee,email:email.trim()||"customer@email.com",shopId:shop._id,address:dropoff.address,note:instructions.trim(),_restaurant:{shopId:shop._id,customerName:name.trim(),customerPhone:phone.trim(),pickup,dropoff,bikeId:bike._id,distanceKm:confirmedQuote.distanceKm,quoteToken:confirmedQuote.quoteToken}});
      return;
    }
    try {
      setQuoting(true);
      const quote = await api.post<{ quoteToken: string; distanceKm: number; deliveryFee: number }>("/orders/restaurant-quote", {
        shopId: shop._id,
        tenantId: serviceLocation.tenantId,
        bikeId: bike._id,
        deliveryAddress: dropoff.address,
        dropoff: { latitude: dropoff.latitude, longitude: dropoff.longitude, address: dropoff.address },
      });
      if (!quote?.quoteToken || !Number.isFinite(Number(quote.deliveryFee)) || Number(quote.deliveryFee) <= 0) throw new Error("The server did not return a valid delivery quote.");
      setConfirmedQuote({ quoteToken: quote.quoteToken, distanceKm: Number(quote.distanceKm), deliveryFee: Number(quote.deliveryFee) });
    } catch (e: any) {
      Alert.alert("Unable to calculate delivery fee", e?.message || "Please check your connection and try again.");
    } finally { setQuoting(false); }
  }

  return <KeyboardAvoidingView style={s.screen} behavior={Platform.OS==="ios"?"padding":undefined}>
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <View style={s.hero}>
        <Text style={s.eyebrow}>SELECTED RESTAURANT</Text>
        <Text style={s.title}>{shop.name}</Text>
        <Text style={s.address}>📍 {shop.location.address||"Restaurant pickup point"}</Text>
        <Text style={s.help}>Tell us what you want the rider to buy. No menu browsing is required.</Text>
      </View>
      <Text style={s.section}>Your details</Text>
      <Text style={s.label}>Full name</Text><TextInput style={s.input} value={name} onChangeText={setName} placeholder="Enter your full name"/>
      <Text style={s.label}>Phone number</Text><TextInput style={s.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="08012345678"/>
      <Text style={s.label}>Email for payment receipt</Text><TextInput style={s.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none"/>
      <LocationSearchInput label="Delivery location" icon="🏁" placeholder="Search delivery address in your selected state" value={address} onChangeAddress={v=>{setAddress(v);setDropoff(null);setConfirmedQuote(null);}} onSelectLocation={(p,a)=>{setDropoff({...p,address:a});setAddress(a);setError("");setConfirmedQuote(null);}} onServiceAreaFail={()=>{getServiceLocation().then(location=>setError(serviceAreaMessage(location?.state || "Kaduna")));}}/>
      <Text style={s.label}>What should the rider buy?</Text>
      <TextInput style={[s.input,s.multiline]} value={instructions} onChangeText={setInstructions} multiline textAlignVertical="top" placeholder="Describe items, quantities, preferred brand or other instructions"/>
      <Text style={s.section}>Delivery option</Text>
      {loading?<ActivityIndicator style={{margin:20}}/>:bikes.length===0?<Text style={s.error}>No active delivery option available.</Text>:bikes.map(b=><Pressable key={b._id} onPress={()=>setBikeId(b._id)} style={[s.bike,bikeId===b._id&&s.selected]}><View style={{flex:1}}><Text style={s.bikeName}>{b.name}</Text><Text style={s.muted}>{b.description||"Delivery rider"}</Text><Text style={s.muted}>Base ₦{Number(b.baseFare).toLocaleString("en-NG")} · ₦{Number(b.pricePerKm).toLocaleString("en-NG")}/km</Text></View><Text style={s.radio}>{bikeId===b._id?"●":"○"}</Text></Pressable>)}
      <View style={s.summary}>
        <View style={s.row}><Text style={s.muted}>{confirmedQuote ? "Confirmed distance" : "Estimated distance"}</Text><Text style={s.strong}>{confirmedQuote ? confirmedQuote.distanceKm.toFixed(2)+" km" : distance?distance.toFixed(1)+" km (estimate)":"Choose address"}</Text></View>
        <View style={s.row}><Text style={s.muted}>{confirmedQuote ? "Confirmed delivery fee" : "Estimated delivery fee"}</Text><Text style={s.fee}>{fee?"₦"+fee.toLocaleString("en-NG"):"—"}</Text></View>
        <Text style={s.disclaimer}>{confirmedQuote ? "This delivery quote is confirmed by AW Delivery and expires in 10 minutes. Item purchase cost is not included." : "Estimate only. Tap Calculate Delivery Cost to get the server-confirmed fee before payment. Item purchase cost is not included."}</Text>
      </View>
      {!!error&&<Text style={s.error}>{error}</Text>}
      <Pressable onPress={continuePayment} disabled={quoting||!dropoff||!bike||!name.trim()||phone.replace(/\D/g,"").length<10||(confirmedQuote?confirmedQuote.deliveryFee:estimatedFee)<=0} style={({pressed})=>[s.button,(quoting||!dropoff||!bike||!name.trim()||phone.replace(/\D/g,"").length<10||(confirmedQuote?confirmedQuote.deliveryFee:estimatedFee)<=0)&&s.disabled,pressed&&{opacity:.8}]}><Text style={s.buttonText}>{quoting?"Calculating final fee…":confirmedQuote?"Pay confirmed delivery fee":"Calculate delivery cost"}</Text><Text style={s.buttonText}>{fee?"₦"+fee.toLocaleString("en-NG"):""}</Text></Pressable>
    </ScrollView>
  </KeyboardAvoidingView>;
}
const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:"#f8fafc"},content:{padding:18,paddingBottom:36},
 hero:{backgroundColor:"#111827",padding:20,borderRadius:22,marginBottom:16},eyebrow:{color:"#c4b5fd",fontSize:11,fontWeight:"900"},title:{color:"#fff",fontSize:23,fontWeight:"900",marginTop:8},address:{color:"#e2e8f0",marginTop:8},help:{color:"#cbd5e1",marginTop:12,lineHeight:20},
 section:{fontSize:19,fontWeight:"900",color:"#0f172a",marginTop:18,marginBottom:6},label:{fontWeight:"800",color:"#334155",marginTop:12,marginBottom:6},input:{backgroundColor:"#fff",borderWidth:1,borderColor:"#dbe3ee",borderRadius:13,minHeight:50,paddingHorizontal:14,color:"#0f172a"},multiline:{minHeight:90,paddingTop:12},bike:{backgroundColor:"#fff",borderWidth:1,borderColor:"#e2e8f0",borderRadius:15,padding:14,marginTop:9,flexDirection:"row",alignItems:"center"},selected:{borderColor:"#6d28d9",borderWidth:2},bikeName:{fontWeight:"900",color:"#0f172a"},muted:{color:"#64748b",marginTop:5,fontSize:13},radio:{fontSize:22,color:"#6d28d9",marginLeft:12},summary:{backgroundColor:"#fff",borderRadius:16,padding:16,marginTop:20,borderWidth:1,borderColor:"#e2e8f0"},row:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginVertical:5},strong:{fontWeight:"800",color:"#0f172a"},fee:{fontSize:20,fontWeight:"900",color:"#6d28d9"},disclaimer:{fontSize:11,color:"#64748b",lineHeight:17,marginTop:10},button:{marginTop:18,padding:17,backgroundColor:"#6d28d9",borderRadius:15,flexDirection:"row",justifyContent:"space-between"},buttonText:{color:"#fff",fontWeight:"900"},disabled:{opacity:.4},error:{color:"#b91c1c",marginTop:12,fontWeight:"700"}
});