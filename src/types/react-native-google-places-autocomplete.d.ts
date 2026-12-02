declare module "react-native-google-places-autocomplete" {
  import * as React from "react";
  import {
    StyleProp,
    ViewStyle,
  } from "react-native";


 export interface GooglePlacesAutocompleteProps {

  placeholder?: string;

  fetchDetails?: boolean;

  debounce?: number;

  enablePoweredByContainer?: boolean;

  enableHighAccuracyLocation?: boolean;

  minLength?: number;

  predefinedPlaces?: any[];

  currentLocation?: boolean;

  currentLocationLabel?: string;

  nearbyPlacesAPI?: string;

  listViewDisplayed?: boolean;

  keyboardShouldPersistTaps?: boolean | string;

  query?: {
    key?: string;
    language?: string;
    components?: string;
  };

  onPress?: (
    data:any,
    details:any
  ) => void;

  onFail?:(
    error:any
  )=>void;

  textInputProps?: any;

  styles?: any;

  renderLeftButton?:()=>any;

  renderRightButton?:()=>any;

}


  export class GooglePlacesAutocomplete
    extends React.Component<GooglePlacesAutocompleteProps> {}

}