export type ArtistType = 'junior' | 'senior' | 'lead' | 'only-lead';

export type RegionType = 'Toronto' | 'Calgary' | 'Vancouver';

export interface ServicePerson {
  needsHairAndMakeup: boolean;
  needsMakeupOnly: boolean;
  needsHairOnly: boolean;
  needsExtensions: boolean;
  needsJewelrySetting: boolean;
}

export interface ServicePricing {
  id: string;
  regionIds: string[];
  artistType: ArtistType;
  category: string;
  clientPrice: number;
  hairAndMakeup: number;
  makeupOnly: number;
  hairOnly: number;
}

// Add the missing Address interface
export interface Address {
  street: string;
  city: string;
  province: string;
  postalCode: string;
  region: string;
}

export interface BookingFormData {
  selectedDate: string;
  artistType: ArtistType;
  numberOfPeople: number;
  regionId?: string;
  regionName?: string;
  basePrice: number;
  taxRate: number;
  taxName: string;
  travelFee: number;
  hairExtensionsCount: number;
  jewelrySettingCount: number;
  services: ServicePerson[];
  finishByTime?: string;
  address?: Address;
  hairAndMakeupCount?: number;
  makeupOnlyCount?: number;
  hairOnlyCount?: number;
}

export interface Region {
  id: string;
  name: string;
  province: string;
  travelFee: number;
  taxRate: number;
  taxName: string;
  cities: string[];
  pricingRollup: {
    hairExtensions: number;
    jewelrySetting: number;
    travelFee: number;
    additionalArtistFee: number;
    earlyFee: number;
  };
}

export interface Tier {
  id: string;
  name: string;
  minPeople: number;
  maxPeople: number;
  pricePerPerson: number;
  regionId: string;
  artistType: ArtistType;
}

export interface PriceBreakdown {
  subtotal: number;
  travelFee: number;
  earlyFee: number;
  additionalArtistFee: number;
  extensionsFee: number;
  jewelryFee: number;
  tax: number;
  total: number;
  deposit: number;
}

// Optional: Add these additional types if needed
export interface ClientInfo {
  name: string;
  email: string;
  phone: string;
}

export interface ContractData {
  clientInfo: ClientInfo;
  signature: string;
  agreedToTerms: boolean;
  priceBreakdown: PriceBreakdown;
}

export interface ArtistPricingRecord {
  junior: { hairAndMakeup: number; makeupOnly: number; hairOnly: number };
  senior: { hairAndMakeup: number; makeupOnly: number; hairOnly: number };
  lead: { hairAndMakeup: number; makeupOnly: number; hairOnly: number };
  'only-lead': { hairAndMakeup: number; makeupOnly: number; hairOnly: number };
}