export const SERVICE_STATE = 'Kaduna';

export function isKadunaAddress(value?: string) {
  return String(value || '').toLowerCase().includes('kaduna');
}

export function serviceAreaMessage() {
  return `Service is currently available only within ${SERVICE_STATE} State.`;
}