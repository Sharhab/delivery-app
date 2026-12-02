/**
 * Dynamic Expo configuration.
 *
 * Google Maps Android key is injected by EAS at build time.
 * Set GOOGLE_MAPS_API_KEY in the EAS environment; never commit the key.
 */
export default ({ config }) => {
  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY;

  return {
    ...config,
    android: {
      ...config.android,
      config: {
        ...config.android?.config,
        googleMaps: {
          ...config.android?.config?.googleMaps,
          apiKey: googleMapsApiKey || "",
        },
      },
    },
    ios: {
      ...config.ios,
      infoPlist: {
        ...config.ios?.infoPlist,
        NSLocationWhenInUseUsageDescription:
          "AW Delivery uses your location to set your pickup point and display delivery routes.",
      },
    },
  };
};
