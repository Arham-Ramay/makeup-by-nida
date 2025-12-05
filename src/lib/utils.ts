import { BookingFormData, PriceBreakdown } from '@/app/types';
import { fetchArtistServicePricing, fetchRegionsWithAllFields } from '@/lib/airtable';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function validatePostalCode(postalCode: string): boolean {
  const canadianPostalCode = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/;
  return canadianPostalCode.test(postalCode);
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-CA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export async function calculatePrice(formData: Partial<BookingFormData>): Promise<PriceBreakdown> {
  const { 
    numberOfPeople = 1, 
    artistType, 
    services = [],
    hairExtensionsCount = 0,
    jewelrySettingCount = 0,
    travelFee = 0,
    taxRate = 0,
    finishByTime,
    regionId
  } = formData;

  let subtotal = 0;

  // Calculate base service prices from services array
  if (services.length > 0 && artistType && regionId) {
    // Fetch service pricing from Airtable
    for (const service of services) {
      if (service.needsHairAndMakeup) {
        const pricing = await fetchArtistServicePricing(regionId, artistType);
        subtotal += pricing?.hairAndMakeup || 0;
      } else if (service.needsMakeupOnly) {
        const pricing = await fetchArtistServicePricing(regionId, artistType);
        subtotal += pricing?.makeupOnly || 0;
      } else if (service.needsHairOnly) {
        const pricing = await fetchArtistServicePricing(regionId, artistType);
        subtotal += pricing?.hairOnly || 0;
      }
    }
  }

  // Get region data for additional fees
  let extensionsFee = 0;
  let jewelryFee = 0;
  let earlyFee = 0;
  let additionalArtistFee = 0;
  
  if (regionId) {
    const regions = await fetchRegionsWithAllFields();
    const region = regions.find(r => r.id === regionId);
    
    if (region) {
      extensionsFee = hairExtensionsCount * (region.pricingRollup.hairExtensions || 0);
      jewelryFee = jewelrySettingCount * (region.pricingRollup.jewelrySetting || 0);
      
      // Additional artist fee (if more than 2 people)
      additionalArtistFee = numberOfPeople > 2 ? 
        (numberOfPeople - 2) * (region.pricingRollup.additionalArtistFee || 0) : 0;

      // Early fee (if start time is 6AM or earlier)
      if (finishByTime) {
        const timeMatch = finishByTime.match(/^(\d+):/);
        if (timeMatch) {
          const hour = parseInt(timeMatch[1]);
          const isPM = finishByTime.includes('PM');
          const hour24 = isPM && hour !== 12 ? hour + 12 : hour === 12 && !isPM ? 0 : hour;
          earlyFee = hour24 <= 6 ? (region.pricingRollup.earlyFee || 0) : 0;
        }
      }
    }
  }

  // Calculate tax and total
  const taxableAmount = subtotal + travelFee + earlyFee + additionalArtistFee + extensionsFee + jewelryFee;
  const tax = taxableAmount * taxRate;
  const total = taxableAmount + tax;
  const deposit = total * 0.5;

  return {
    subtotal,
    travelFee,
    earlyFee,
    additionalArtistFee,
    extensionsFee,
    jewelryFee,
    tax,
    total,
    deposit,
  };
}