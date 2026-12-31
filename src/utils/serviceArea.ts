export function normalizeState(value?: string) {
  return String(value || '').trim().toLowerCase().replace(/\\s+state$/i, '').replace(/\\s+/g, ' ');
}

/**
 * Validate against Mapbox's structured region context. Address text alone is
 * unsafe because a street may contain another state's name.
 */
export function isMapboxFeatureInState(
  feature: { context?: Array<{ id?: string; text?: string }> },
  state?: string
) {
  const expected = normalizeState(state);
  if (!expected) return false;
  const region = feature.context?.find((item) => item.id?.startsWith('region.'));
  return normalizeState(region?.text) === expected;
}

export function isAddressInState(value?: string, state?: string) {
  const address = String(value || '').toLowerCase().replace(/\\s+state\\b/g, ' ');
  const expected = normalizeState(state);
  return !!address && !!expected && address.includes(expected);
}

export function serviceAreaMessage(state = 'Kaduna') {
  return `Service is currently available only within ${state} State.`;
}
