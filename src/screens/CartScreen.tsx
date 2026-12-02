import React, { useState } from "react";

import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
} from "react-native";

import { useCart } from "../store/cart";


export default function CartScreen({
  navigation,
}: any) {


  const {
    lines,
    addItem,
    removeItem,
    total,
    clear,
    shopIdInCart,
  } = useCart();


  const [confirmClear,setConfirmClear] =
    useState(false);



  const onClear = () => {

    if(!confirmClear){

      setConfirmClear(true);

      setTimeout(
        ()=>setConfirmClear(false),
        2200
      );

      return;
    }


    clear();

    setConfirmClear(false);
  };




  if(lines.length===0){

    return (

      <View style={styles.center}>

        <Text style={{fontSize:44}}>
          🛒
        </Text>


        <Text style={styles.title}>
          Your cart is empty
        </Text>


        <Text style={styles.sub}>
          Add items from a restaurant to continue.
        </Text>



        <Pressable
          style={styles.primaryBtn}
          onPress={()=>
            navigation.goBack()
          }
        >

          <Text style={styles.primaryBtnText}>
            Browse Restaurants
          </Text>

        </Pressable>


      </View>

    );

  }





  return (

    <View style={{flex:1}}>


      <View style={styles.header}>


        <View style={{flex:1}}>

          <Text style={styles.h1}>
            Your Food Cart
          </Text>


          <Text style={styles.headerSub}>
            Restaurant: {shopIdInCart}
          </Text>


        </View>



        <Pressable
          style={styles.ghostBtn}
          onPress={()=>
            navigation.goBack()
          }
        >

          <Text style={styles.ghostText}>
            Continue
          </Text>

        </Pressable>


      </View>





      <FlatList

        data={lines}

        keyExtractor={
          (l)=>
          `${l.shopId}_${l.item.id}`
        }


        contentContainerStyle={{
          padding:16,
          paddingBottom:240
        }}



        renderItem={({item})=>(


          <View style={styles.row}>


            <View style={{flex:1}}>


              <Text style={styles.name}>
                {item.item.name}
              </Text>


              <Text style={styles.price}>
                ₦{item.item.price.toLocaleString()}
              </Text>


              <Text style={styles.qtyText}>
                Quantity: {item.qty}
              </Text>


            </View>




            <View style={styles.qtyRow}>


              <Pressable

                style={styles.qtyBtn}

                onPress={()=>
                  removeItem(
                    item.shopId,
                    item.item.id
                  )
                }

              >

                <Text style={styles.qtyBtnText}>
                  −
                </Text>

              </Pressable>



              <Text style={styles.qty}>
                {item.qty}
              </Text>



              <Pressable

                style={styles.qtyBtn}

                onPress={()=>
                  addItem(
                    item.shopId,
                    item.item
                  )
                }

              >

                <Text style={styles.qtyBtnText}>
                  +
                </Text>


              </Pressable>



            </View>



          </View>


        )}

      />





      <View style={styles.bottom}>


        <View style={styles.summaryCard}>


          <View style={styles.sumRow}>

            <Text style={styles.sumLabel}>
              Food Items
            </Text>


            <Text style={styles.sumValue}>
              {lines.length}
            </Text>


          </View>




          <View style={styles.sumRow}>

            <Text style={styles.sumLabel}>
              Food Amount
            </Text>


            <Text style={styles.sumValue}>
              ₦{total.toLocaleString()}
            </Text>


          </View>



          <View style={styles.sumDivider}/>



          <Text style={styles.note}>
            Rider delivery fee will be calculated after
            selecting pickup and dropoff location.
          </Text>



        </View>






        <View style={styles.actionsRow}>


          <Pressable
            style={styles.clear}
            onPress={onClear}
          >

            <Text style={styles.clearText}>
              {
                confirmClear
                ?
                "Tap again to clear"
                :
                "Clear"
              }
            </Text>


          </Pressable>





          <Pressable

            style={styles.checkout}

            onPress={()=>


              navigation.navigate(
                "RiderRequest",
                {

                  type:"restaurant",

                  shopId:shopIdInCart,

                  items:lines,

                  foodTotal:total,

                }

              )

            }

          >


            <Text style={styles.checkoutText}>
              Request Rider
            </Text>


            <Text style={styles.checkoutText}>
              🚴
            </Text>


          </Pressable>



        </View>




      </View>


    </View>

  );

}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  title: { marginTop: 10, fontSize: 18, fontWeight: '900' },
  sub: { marginTop: 6, color: '#555', textAlign: 'center' },

  primaryBtn: {
    marginTop: 18,
    backgroundColor: '#111',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  primaryBtnText: { color: '#fff', fontWeight: '900' },

  header: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  h1: { fontSize: 18, fontWeight: '900' },
  headerSub: { marginTop: 4, color: '#666', fontWeight: '800' },

  ghostBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.06)',
  },
  ghostText: { fontWeight: '900', color: '#111' },

  row: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: { fontWeight: '900', color: '#111' },
  price: { marginTop: 6, fontWeight: '900', color: '#0a7' },
  qtyText: {
  marginTop: 5,
  color: "#64748b",
  fontSize: 12,
  fontWeight: "700",
},

note: {
  marginTop: 8,
  color: "#64748b",
  fontSize: 12,
  fontWeight: "700",
  lineHeight: 18,
},

  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: { color: '#fff', fontWeight: '900', fontSize: 18 },
  qty: { width: 28, textAlign: 'center', fontWeight: '900' },

  bottom: { position: 'absolute', left: 16, right: 16, bottom: 16, gap: 10 },

  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  sumLabel: { color: '#555', fontWeight: '800' },
  sumValue: { fontWeight: '900', color: '#111' },
  sumDivider: { height: 1, backgroundColor: 'rgba(0,0,0,0.06)', marginVertical: 8 },
  sumTotalLabel: { fontWeight: '900', fontSize: 16, color: '#111' },
  sumTotalValue: { fontWeight: '900', fontSize: 16, color: '#111' },

  actionsRow: { gap: 10 },
  clear: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  clearText: { fontWeight: '900', color: '#111' },

  checkout: {
    backgroundColor: '#111',
    padding: 14,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  checkoutText: { color: '#fff', fontWeight: '900' },

  small: { color: '#666', fontSize: 12, fontWeight: '700' },
});