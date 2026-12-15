import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  Pressable,
  TextInput,
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import MapView, {
  Marker,
  Polyline,
  MapPressEvent,
} from "react-native-maps";

import * as Location from "expo-location";

import {
  api,
  toPublicImageUrl,
} from "../api/clients";

import {
  isKadunaAddress,
  serviceAreaMessage,
} from "../utils/serviceArea";

import LocationSearchInput from "../components/LocationSearchInput";


type LatLng = {
  latitude: number;
  longitude: number;
};


type RiderBike = {
  _id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  baseFare: number;
  pricePerKm: number;
  isActive?: boolean;
};



function haversineKm(
  a: LatLng,
  b: LatLng
) {
  const toRad = (v: number) =>
    (v * Math.PI) / 180;

  const R = 6371;

  const dLat = toRad(
    b.latitude - a.latitude
  );

  const dLon = toRad(
    b.longitude - a.longitude
  );

  const x =
    Math.sin(dLat / 2) *
      Math.sin(dLat / 2) +
    Math.cos(
      toRad(a.latitude)
    ) *
      Math.cos(
        toRad(b.latitude)
      ) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  return (
    2 *
    R *
    Math.atan2(
      Math.sqrt(x),
      Math.sqrt(1 - x)
    )
  );
}



export default function RiderRequestScreen({
  navigation,
}: any) {


  const mapRef =
    useRef<MapView | null>(null);



  const [
    bikes,
    setBikes,
  ] = useState<RiderBike[]>([]);



  const [
    selectedBike,
    setSelectedBike,
  ] =
    useState<RiderBike | null>(null);



  const [
    bikesLoading,
    setBikesLoading,
  ] = useState(true);



  const [
    bikesError,
    setBikesError,
  ] =
    useState<string | null>(null);



  const [
    phone,
    setPhone,
  ] = useState("");



  const [
    pickupAddress,
    setPickupAddress,
  ] = useState("");



  const [
    dropoffAddress,
    setDropoffAddress,
  ] = useState("");



  const [
    pickupLoc,
    setPickupLoc,
  ] =
    useState<LatLng | null>(null);



  const [
    dropoffLoc,
    setDropoffLoc,
  ] =
    useState<LatLng | null>(null);



  const [
    loadingLoc,
    setLoadingLoc,
  ] = useState(false);



  const [
    err,
    setErr,
  ] =
    useState<string | null>(null);



  const cleanPhone =
    phone.replace(/\D/g, "");



  const loadBikes =
    useCallback(
      async () => {

        try {

          setBikesLoading(true);

          setBikesError(null);


          const response =
            await api.get<RiderBike[]>(
              "/catalog/rider-bikes"
            );


          setBikes(
            Array.isArray(response)
              ? response.filter(
                  (bike) =>
                    bike.isActive !== false
                )
              : []
          );


        } catch (error:any) {

          console.log(error);

          setBikes([]);

          setBikesError(
            error?.message ||
            "Unable to load rider bikes."
          );


        } finally {

          setBikesLoading(false);

        }

      },
      []
    );



  useEffect(() => {

    loadBikes();

  }, [loadBikes]);





  useEffect(() => {

    if(!selectedBike)
      return;



    let mounted = true;



    async function detectLocation(){

      try {


        setLoadingLoc(true);

        setErr(null);



        const permission =
          await Location.requestForegroundPermissionsAsync();



        if(permission.status !== "granted"){

          setErr(
            "Location permission denied."
          );

          return;

        }



        const position =
          await Location.getCurrentPositionAsync({
            accuracy:
              Location.Accuracy.High,
          });



        const current = {

          latitude:
            position.coords.latitude,

          longitude:
            position.coords.longitude,

        };



        if(!mounted)
          return;



        setPickupLoc(current);



        const result =
          await Location.reverseGeocodeAsync(
            current
          );



        const place =
          result[0];



        const address =
          [
            place?.name,
            place?.street,
            place?.district,
            place?.city,
            place?.region,
          ]
          .filter(Boolean)
          .join(", ");



        setPickupAddress(
          address ||
          "Current Location"
        );



        mapRef.current?.animateToRegion(
          {
            latitude:
              current.latitude,

            longitude:
              current.longitude,

            latitudeDelta:
              0.03,

            longitudeDelta:
              0.03,
          },
          800
        );


      } catch {


        setErr(
          "Unable to detect location."
        );


      } finally {

        setLoadingLoc(false);

      }

    }



    detectLocation();



    return()=>{

      mounted=false;

    };


  },[selectedBike]);




  const distanceKm =
    useMemo(()=>{


      if(
        !pickupLoc ||
        !dropoffLoc
      )
        return 0;



      return haversineKm(
        pickupLoc,
        dropoffLoc
      );


    },[
      pickupLoc,
      dropoffLoc,
    ]);





  const amount =
    useMemo(()=>{


      if(
        !selectedBike ||
        distanceKm <=0
      )
        return 0;



      const base =
        Number(
          selectedBike.baseFare || 0
        );



      const perKm =
        Number(
          selectedBike.pricePerKm || 0
        );



      return Math.max(
        base,
        Math.round(
          base +
          distanceKm * perKm
        )
      );


    },[
      selectedBike,
      distanceKm,
    ]);

      const changeBike =
    useCallback(() => {

      setSelectedBike(null);

      setPhone("");

      setPickupAddress("");

      setDropoffAddress("");

      setPickupLoc(null);

      setDropoffLoc(null);

      setErr(null);

    }, []);



  const goPay =
    useCallback(() => {


      if(
        !selectedBike ||
        !pickupLoc ||
        !dropoffLoc
      ){
        return;
      }



      if(
        !isKadunaAddress(pickupAddress) ||
        !isKadunaAddress(dropoffAddress)
      ){

        Alert.alert(
          "Outside Service Area",
          serviceAreaMessage(serviceLocation?.state || "Kaduna")
        );

        return;

      }



      navigation.navigate(
        "Paystack",
        {

          amount,


          email:
            "customer@email.com",


          shopId:
            "rider",



          address:
`Phone: ${phone}
Pickup: ${pickupAddress}
Dropoff: ${dropoffAddress}`,



          note:
            `Rider Request • ${selectedBike.name}`,



          _rider: {

            bike:selectedBike,


            pickup:{
              ...pickupLoc,
              address:pickupAddress,
            },


            dropoff:{
              ...dropoffLoc,
              address:dropoffAddress,
            },


            phone,


            amount,


            distanceKm,

          },

        }
      );


    },[
      amount,
      distanceKm,
      navigation,
      phone,
      pickupAddress,
      dropoffAddress,
      pickupLoc,
      dropoffLoc,
      selectedBike,
    ]);





  useEffect(()=>{


    if(
      !pickupLoc ||
      !dropoffLoc
    )
      return;



    mapRef.current?.fitToCoordinates(
      [
        pickupLoc,
        dropoffLoc,
      ],
      {

        animated:true,

        edgePadding:{
          top:100,
          bottom:100,
          left:60,
          right:60,
        },

      }
    );


  },[
    pickupLoc,
    dropoffLoc,
  ]);





  const onMapPress =
    useCallback(
      async(
        event:MapPressEvent
      )=>{


        const point =
          event.nativeEvent.coordinate;



        try{


          const result =
            await Location.reverseGeocodeAsync(
              point
            );



          const place =
            result[0];



          const address =
            [
              place?.name,
              place?.street,
              place?.district,
              place?.city,
              place?.region,
            ]
            .filter(Boolean)
            .join(", ");




          if(
            !isAddressInState(address, (await getServiceLocation())?.state)
          ){

            Alert.alert(
              "Outside Service Area",
              serviceAreaMessage(serviceLocation?.state || "Kaduna")
            );

            return;

          }





          if(!pickupLoc){


            setPickupLoc(point);

            setPickupAddress(address);



          }else{


            setDropoffLoc(point);

            setDropoffAddress(address);


          }



        }catch{


          Alert.alert(
            "Location Error",
            "Unable to read this location."
          );


        }



      },
      [
        pickupLoc,
      ]
    );





  const canPay =
    !!selectedBike &&
    !!pickupLoc &&
    !!dropoffLoc &&
    cleanPhone.length >= 10 &&
    amount > 0;




  const initialRegion = {

    latitude:
      pickupLoc?.latitude ??
      10.5105,


    longitude:
      pickupLoc?.longitude ??
      7.4165,


    latitudeDelta:
      0.12,


    longitudeDelta:
      0.12,

  };






  /*
    BIKE SELECT SCREEN
  */


  if(!selectedBike){


    return(

      <View style={styles.chooseScreen}>


        <View style={styles.chooseHero}>


          <Text style={styles.heroSmall}>
            AUTA WAZIRI DELIVERY
          </Text>


          <Text style={styles.heroTitle}>
            Choose Rider Bike
          </Text>


          <Text style={styles.heroSub}>
            Select a rider type before creating delivery request.
          </Text>


        </View>





        {
          bikesLoading ? (


            <View style={styles.centerBox}>


              <ActivityIndicator size="large"/>


              <Text style={styles.infoText}>
                Loading bikes...
              </Text>


            </View>


          )

          :


          bikesError ? (


            <View style={styles.centerBox}>


              <Text style={styles.error}>
                {bikesError}
              </Text>


              <Pressable
                style={styles.retryBtn}
                onPress={loadBikes}
              >

                <Text style={styles.retryText}>
                  Retry
                </Text>


              </Pressable>


            </View>


          )

          :



          <FlatList

            data={bikes}


            keyExtractor={
              item=>item._id
            }


            showsVerticalScrollIndicator={false}


            contentContainerStyle={
              styles.bikeList
            }



            renderItem={
              ({item})=>{


                const image =
                  toPublicImageUrl(
                    item.imageUrl
                  );



                return(


                  <Pressable

                    style={styles.bikeCard}

                    onPress={()=>
                      setSelectedBike(item)
                    }

                  >


                    {
                      image ?


                      <Image

                        source={{
                          uri:image
                        }}

                        style={
                          styles.bikeImage
                        }

                      />


                      :


                      <View
                        style={
                          styles.bikeImageFallback
                        }
                      >

                        <Text style={{
                          fontSize:55
                        }}>
                          🛵
                        </Text>

                      </View>


                    }




                    <View style={styles.bikeBody}>


                      <Text style={styles.bikeName}>
                        {item.name}
                      </Text>



                      <Text style={styles.bikeDesc}>
                        {
                          item.description ||
                          "Fast delivery rider"
                        }
                      </Text>




                      <View style={styles.priceRow}>


                        <Text style={styles.priceValue}>
                          Base ₦
                          {
                            item.baseFare.toLocaleString()
                          }
                        </Text>



                        <Text style={styles.priceValue}>
                          /Km ₦
                          {
                            item.pricePerKm.toLocaleString()
                          }
                        </Text>


                      </View>




                      <View style={styles.selectBtn}>


                        <Text style={styles.selectBtnText}>
                          Select Bike
                        </Text>


                      </View>



                    </View>


                  </Pressable>


                );


              }
            }


          />

        }


      </View>


    );


  }
    return (

    <KeyboardAvoidingView

      style={styles.requestScreen}

      behavior={
        Platform.OS === "ios"
          ? "padding"
          : undefined
      }

    >


      <View style={styles.formContainer}>


        <ScrollView

          showsVerticalScrollIndicator={false}

          keyboardShouldPersistTaps="handled"

          contentContainerStyle={
            styles.top
          }

        >


          <Text style={styles.h1}>
            Request Rider 🛵
          </Text>



          <Pressable

            style={styles.selectedBikeBox}

            onPress={changeBike}

          >

            <Text style={styles.selectedBikeName}>

              {selectedBike.name}

            </Text>


            <Text style={styles.changeBike}>

              Tap to change rider type

            </Text>


          </Pressable>





          {
            loadingLoc &&

            <View style={styles.infoRow}>

              <ActivityIndicator/>


              <Text style={styles.infoText}>
                Detecting pickup location...
              </Text>


            </View>

          }




          {
            err &&

            <Text style={styles.error}>
              {err}
            </Text>

          }





          <Text style={styles.label}>
            Customer phone
          </Text>


          <TextInput

            value={phone}

            onChangeText={setPhone}

            keyboardType="phone-pad"

            placeholder="08012345678"

            placeholderTextColor="#94a3b8"

            style={styles.input}

          />





          <LocationSearchInput

            label="Pickup location"

            icon="📍"

            placeholder="Search pickup location"

            value={pickupAddress}

            onChangeAddress={
              setPickupAddress
            }


            onSelectLocation={
              (location,address)=>{

                setPickupLoc(location);

                setPickupAddress(address);

              }
            }


            onServiceAreaFail={()=>{

              setErr(
                serviceAreaMessage()
              );

            }}

          />





          <LocationSearchInput

            label="Dropoff location"

            icon="🏁"

            placeholder="Search destination"

            value={dropoffAddress}


            onChangeAddress={
              setDropoffAddress
            }


            onSelectLocation={
              (location,address)=>{


                setDropoffLoc(location);

                setDropoffAddress(address);


              }
            }



            onServiceAreaFail={()=>{

              setErr(
                serviceAreaMessage()
              );

            }}


          />






          <View style={styles.summaryBox}>


            <View style={styles.summary}>


              <Text style={styles.sumLabel}>
                Distance
              </Text>


              <Text style={styles.sumText}>

                {
                  distanceKm
                  ? `${distanceKm.toFixed(1)} km`
                  : "--"
                }

              </Text>


            </View>





            <View style={styles.summary}>


              <Text style={styles.sumLabel}>
                Delivery Fee
              </Text>



              <Text style={styles.sumAmount}>

                {
                  amount
                  ? `₦${amount.toLocaleString()}`
                  : "--"
                }

              </Text>


            </View>



          </View>






          <Pressable

            disabled={!canPay}

            onPress={goPay}


            style={[
              styles.payBtn,
              {
                opacity:
                  canPay ? 1 : 0.5
              }
            ]}


          >


            <Text style={styles.payText}>
              Pay & Request Rider
            </Text>


            <Text style={styles.payText}>

              ₦{amount.toLocaleString()}

            </Text>


          </Pressable>




        </ScrollView>


      </View>






      <View style={styles.mapContainer}>


        <MapView

          ref={mapRef}

          style={styles.map}

          initialRegion={initialRegion}

          onPress={onMapPress}

        >



          {
            pickupLoc &&

            <Marker

              coordinate={pickupLoc}

              title="Pickup"

              pinColor="green"

            />

          }





          {
            dropoffLoc &&

            <Marker

              coordinate={dropoffLoc}

              title="Dropoff"

              pinColor="red"

            />

          }






          {
            pickupLoc &&
            dropoffLoc &&


            <Polyline

              coordinates={[
                pickupLoc,
                dropoffLoc
              ]}

              strokeWidth={4}

            />

          }



        </MapView>


      </View>



    </KeyboardAvoidingView>


  );

}






const styles = StyleSheet.create({

chooseScreen:{
  flex:1,
  backgroundColor:"#f8fafc",
  padding:16,
},


chooseHero:{
  backgroundColor:"#020617",
  padding:22,
  borderRadius:28,
  marginBottom:16,
},


heroSmall:{
  color:"#cbd5e1",
  fontWeight:"900",
},


heroTitle:{
  color:"#fff",
  fontSize:28,
  fontWeight:"900",
  marginTop:8,
},


heroSub:{
  color:"#cbd5e1",
  marginTop:8,
},


bikeList:{
  paddingBottom:30,
  gap:16,
},


bikeCard:{
  backgroundColor:"#fff",
  borderRadius:25,
  overflow:"hidden",
  elevation:4,
},


bikeImage:{
  width:"100%",
  height:180,
},


bikeImageFallback:{
  height:180,
  alignItems:"center",
  justifyContent:"center",
  backgroundColor:"#e2e8f0",
},


bikeBody:{
  padding:16,
},


bikeName:{
  fontSize:20,
  fontWeight:"900",
},


bikeDesc:{
  marginTop:5,
  color:"#64748b",
},


priceRow:{
  flexDirection:"row",
  justifyContent:"space-between",
  marginTop:15,
},


priceValue:{
  fontWeight:"900",
},


selectBtn:{
  marginTop:15,
  backgroundColor:"#020617",
  padding:14,
  borderRadius:16,
  alignItems:"center",
},


selectBtnText:{
  color:"#fff",
  fontWeight:"900",
},


centerBox:{
  flex:1,
  justifyContent:"center",
  alignItems:"center",
},


retryBtn:{
  marginTop:15,
  backgroundColor:"#020617",
  padding:12,
  borderRadius:15,
},


retryText:{
  color:"#fff",
  fontWeight:"900",
},


requestScreen:{
  flex:1,
  backgroundColor:"#fff",
},


formContainer:{
  height:"55%",
},


top:{
  padding:16,
  gap:12,
},


mapContainer:{
  flex:1,
},


map:{
  flex:1,
},


h1:{
  fontSize:24,
  fontWeight:"900",
},


selectedBikeBox:{
  padding:16,
  backgroundColor:"#f8fafc",
  borderRadius:20,
},


selectedBikeName:{
  fontSize:18,
  fontWeight:"900",
},


changeBike:{
  color:"#2563eb",
  marginTop:5,
  fontWeight:"800",
},


infoRow:{
  flexDirection:"row",
  alignItems:"center",
  gap:10,
},


infoText:{
  fontWeight:"700",
},


error:{
  color:"#dc2626",
  fontWeight:"900",
},


label:{
  fontWeight:"900",
},


input:{
  height:52,
  borderRadius:18,
  borderWidth:1,
  borderColor:"#ddd",
  paddingHorizontal:15,
  fontWeight:"700",
},


summaryBox:{
  backgroundColor:"#f8fafc",
  padding:16,
  borderRadius:22,
},


summary:{
  flexDirection:"row",
  justifyContent:"space-between",
  marginBottom:8,
},


sumLabel:{
  fontWeight:"800",
  color:"#64748b",
},


sumText:{
  fontWeight:"900",
},


sumAmount:{
  fontWeight:"900",
  color:"#16a34a",
},


payBtn:{
  backgroundColor:"#020617",
  padding:17,
  borderRadius:20,
  flexDirection:"row",
  justifyContent:"space-between",
},


payText:{
  color:"#fff",
  fontWeight:"900",
},


});