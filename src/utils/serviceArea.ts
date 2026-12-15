export function normalizeState(value?: string) {
  return String(value || '').trim().toLowerCase().replace(/\s+state$/i, '').replace(/\s+/g, ' ');
}

export function isAddressInState(value?: string, state?: string) {
  const address = String(value || '').toLowerCase().replace(/\s+state\b/g, ' ');
  const expected = normalizeState(state);
  return !!address && !!expected && address.includes(expected);
}

export function serviceAreaMessage(state = 'Kaduna') {
  return `Service is currently available only within ${state} State.`;
}
