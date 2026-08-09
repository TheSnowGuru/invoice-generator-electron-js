import type { Client } from '../types';
import { newId } from '../types';

export function blankClient(): Client {
  const now = new Date().toISOString();
  return {
    id: newId(),
    name: '',
    contactName: '',
    email: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: 'London',
    postcode: '',
    country: 'United Kingdom',
    vatNumber: '',
    notes: '',
    createdAt: now,
    updatedAt: now,
  };
}
