import { RegionType } from "@/app/types";

export const TIME_SLOTS = [
  '06:00 AM', '07:00 AM', '08:00 AM', '09:00 AM', '10:00 AM',
  '11:00 AM', '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM',
  '04:00 PM', '05:00 PM', '06:00 PM', '07:00 PM', '08:00 PM',
  '09:00 PM', '10:00 PM', '11:00 PM', '12:00 AM'
];

export const PROVINCES = [
  'Alberta', 'British Columbia', 'Manitoba', 'New Brunswick',
  'Newfoundland and Labrador', 'Nova Scotia', 'Ontario',
  'Prince Edward Island', 'Quebec', 'Saskatchewan', 'Northwest Territories',
  'Nunavut', 'Yukon'
];

// Remove hardcoded regions - will be fetched from Airtable
export const REGIONS: RegionType[] = [];

// Remove hardcoded artist prices - will be fetched from Airtable
export const ARTIST_PRICES = {
  junior: {
    hairMakeup: 0,
    makeupOnly: 0,
    hairOnly: 0,
    label: 'Junior Artist',
    experience: '1-5 years of experience',
  },
  senior: {
    hairMakeup: 0,
    makeupOnly: 0,
    hairOnly: 0,
    label: 'Senior Artist',
    experience: '5+ years of experience',
  },
} as const;

// Remove hardcoded additional fees - will be fetched from Airtable
export const ADDITIONAL_FEES = {
  extensions: 0,
  jewelrySetting: 0,
  additionalArtist: 0,
  earlyFee: 0,
  travelFee: 0,
  taxRate: 0,
} as const;