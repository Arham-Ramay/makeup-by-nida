import { ArtistType, Region, Tier, ServicePricing } from '@/app/types';
import Airtable from 'airtable';

const apiKey = process.env.NEXT_PUBLIC_AIRTABLE_API_KEY || '';
const baseId = process.env.NEXT_PUBLIC_AIRTABLE_BASE_ID || '';

let baseInstance: any = null;
if (apiKey && baseId) {
  try {
    baseInstance = new Airtable({ apiKey }).base(baseId);
  } catch (error) {
  }
}

const getTable = (tableName: string) => {
  if (!baseInstance) return null;
  return baseInstance(tableName);
};

// Helper function to fetch all fields from any table
async function fetchAllFields(tableName: string): Promise<any[]> {
  if (!baseInstance) return [];
  
  try {
    const table = getTable(tableName);
    if (!table) return [];
    
    const records = await table.select().all();
    return records.map((record: any) => {
      const data: any = { id: record.id };
      Object.keys(record.fields).forEach((fieldName) => {
        data[fieldName] = record.get(fieldName);
      });
      return data;
    });
  } catch (error) {
    return [];
  }
}

// Fetch all regions with complete data
export async function fetchRegionsWithAllFields(): Promise<Region[]> {
  if (!baseInstance) {
    return [];
  }

  try {
    const table = getTable('Regions');
    if (!table) {
      return [];
    }

    // Fetch all fields from Regions table
    const allRegions = await fetchAllFields('Regions');
    
    // Fetch Additional Fees to get pricing
    const additionalFees = await fetchAllFields('Additional Fees');

    const regions = await Promise.all(allRegions.map(async (record: any) => {
      const regionId = record.id;
      const regionName = record['Name'] || '';
      
      // Extract province from rollup field
      const provinceRollup = record['Name (from Province)'] || [];
      const province = Array.isArray(provinceRollup) && provinceRollup.length > 0
        ? (typeof provinceRollup[0] === 'string' ? provinceRollup[0] : provinceRollup[0]?.name || provinceRollup[0])
        : '';
      
      // Extract tax rate from rollup
      const taxAmountRollup = record['Tax amount (from Province)'] || [];
      const taxRate = Array.isArray(taxAmountRollup) && taxAmountRollup.length > 0
        ? Number(taxAmountRollup[0]) || 0
        : 0;
      
      // Extract tax name
      const taxNameRollup = record['Tax Name (from Province)'] || [];
      const taxName = Array.isArray(taxNameRollup) && taxNameRollup.length > 0
        ? (typeof taxNameRollup[0] === 'string' ? taxNameRollup[0] : taxNameRollup[0]?.name || taxNameRollup[0])
        : '';
      
      // Get pricing from Additional Fees table
      // Filter fees that match this region
      const regionFees = additionalFees.filter((fee: any) => {
        const feeRegions = fee['Region'] || [];
        if (Array.isArray(feeRegions)) {
          return feeRegions.some((r: any) => {
            const rId = typeof r === 'string' ? r : r?.id || r;
            return rId === regionId || r === regionName;
          });
        }
        return feeRegions === regionId || feeRegions === regionName;
      });
      
      // Extract pricing values
      let hairExtensions = 0;
      let jewelrySetting = 0;
      let travelFee = 0;
      let additionalArtistFee = 0;
      let earlyFee = 0;
      
      regionFees.forEach((fee: any) => {
        const feeName = (fee['Name'] || '').toLowerCase();
        const feePrice = Number(fee['Price'] || fee['Client Price'] || 0);
        
        if (feeName.includes('hair extension')) {
          hairExtensions = Math.max(hairExtensions, feePrice);
        } else if (feeName.includes('jewelry') || feeName.includes('veil') || feeName.includes('dupatta')) {
          jewelrySetting = Math.max(jewelrySetting, feePrice);
        } else if (feeName.includes('travel')) {
          travelFee = Math.max(travelFee, feePrice);
        } else if (feeName.includes('additional artist') || feeName.includes('extra artist')) {
          additionalArtistFee = Math.max(additionalArtistFee, feePrice);
        } else if (feeName.includes('early')) {
          earlyFee = Math.max(earlyFee, feePrice);
        }
      });
      
      return {
        id: regionId,
        name: regionName,
        province: province,
        travelFee: travelFee,
        taxRate: taxRate,
        taxName: taxName,
        cities: await fetchCitiesForRegion(regionId),
        pricingRollup: {
          hairExtensions: hairExtensions,
          jewelrySetting: jewelrySetting,
          travelFee: travelFee,
          additionalArtistFee: additionalArtistFee,
          earlyFee: earlyFee,
        },
      };
    }));

    return regions;
  } catch (err: any) {
    return [];
  }
}

// Fetch cities for a specific region
// Cities are in the Tiers table, linked to Regions
export async function fetchCitiesForRegion(regionId: string): Promise<string[]> {
  if (!baseInstance) {
    return [];
  }

  try {
    // First, get the region name to match against
    const regionsTable = getTable('Regions');
    if (!regionsTable) {
      return [];
    }

    const regionRecord = await regionsTable.find(regionId);
    if (!regionRecord) {
      return [];
    }

    const regionName = regionRecord.get('Name') as string;

    // Try Tiers table first (has Region and Cities columns)
    const tiersTable = getTable('Tiers');
    if (tiersTable) {
      try {
        // Fetch all records from Tiers table
        const allRecords = await tiersTable.select().all();
        
        
        const matchingTiers = allRecords.filter((record: any) => {
          // Get Region field - can be array or single value
          const recordRegion = record.fields['Region'] || 
                              record.get('Region') ||
                              record.fields['Region2'] ||
                              record.get('Region2');
          
          if (!recordRegion) {
            return false;
          }
          
          // Handle array of regions
          if (Array.isArray(recordRegion)) {
            return recordRegion.some((r: any) => {
              if (!r) return false;
              const rId = typeof r === 'string' ? r : (r?.id || r);
              const rName = typeof r === 'string' && !r.startsWith('rec') ? r : (r?.name || r);
              return rId === regionId || rName === regionName || r === regionId || r === regionName;
            });
          }
          
          // Handle single region value
          const rId = typeof recordRegion === 'string' ? recordRegion : (recordRegion?.id || recordRegion);
          const rName = typeof recordRegion === 'string' && !recordRegion.startsWith('rec') 
            ? recordRegion 
            : (recordRegion?.name || recordRegion);
          
          return rId === regionId || rName === regionName || recordRegion === regionId || recordRegion === regionName;
        });


        if (matchingTiers.length > 0) {
          // Extract cities from all matching tiers
          const allCities: string[] = [];
          
          matchingTiers.forEach((record: any) => {
            // Get Cities field - can be array of city names or linked records
            const cities = record.fields['Cities'] || 
                          record.get('Cities') ||
                          record.fields['City Name (from...)'] ||
                          record.get('City Name (from...)');
            
            if (Array.isArray(cities)) {
              cities.forEach((city: any) => {
                if (!city) return;
                // Handle both string city names and linked record objects
                const cityName = typeof city === 'string' 
                  ? city 
                  : (city?.name || city?.fields?.Name || city?.fields?.['City Name'] || city);
                
                if (cityName && typeof cityName === 'string' && !cityName.startsWith('rec') && cityName.trim() !== '') {
                  allCities.push(cityName.trim());
                }
              });
            } else if (cities && typeof cities === 'string' && !cities.startsWith('rec')) {
              allCities.push(cities.trim());
            }
          });

          // Remove duplicates and filter out invalid values
          const uniqueCities = allCities
            .filter((city: string) => city && city.trim() !== '' && !city.startsWith('rec'))
            .filter((city: string, index: number, self: string[]) => self.indexOf(city) === index)
            .sort(); // Sort alphabetically

          if (uniqueCities.length > 0) {
            return uniqueCities;
          }
        }
      } catch (err: any) {
      }
    }

    // Fallback: Try Cities Pricing table
    const citiesPricingTable = getTable('Cities Pricing');
    if (citiesPricingTable) {
      try {
        // Fetch all records from Cities Pricing table
        const allRecords = await citiesPricingTable.select().all();
        
        const cityRecords = allRecords.filter((record: any) => {
          const tierRegion = record.fields['Region (from Tier)'] || 
                           record.get('Region (from Tier)') ||
                           record.fields['Region2 (from Tier)'] ||
                           record.get('Region2 (from Tier)');
          
          if (!tierRegion) return false;
          
          if (Array.isArray(tierRegion)) {
            return tierRegion.some((r: any) => {
              const rId = typeof r === 'string' ? r : (r?.id || r);
              const rName = typeof r === 'string' && !r.startsWith('rec') ? r : (r?.name || r);
              return rId === regionId || rName === regionName || r === regionId || r === regionName;
            });
          }
          
          const rId = typeof tierRegion === 'string' ? tierRegion : (tierRegion?.id || tierRegion);
          const rName = typeof tierRegion === 'string' && !tierRegion.startsWith('rec') 
            ? tierRegion 
            : (tierRegion?.name || tierRegion);
          
          return rId === regionId || rName === regionName || tierRegion === regionId || tierRegion === regionName;
        });

        if (cityRecords.length > 0) {
          const cities = cityRecords
            .map((record: any) => {
              const cityName = record.fields['City Name'] || 
                              record.fields['A City Name'] ||
                              record.get('City Name') || 
                              record.get('A City Name') || '';
              
              if (cityName && typeof cityName === 'string' && !cityName.startsWith('rec') && cityName.trim() !== '') {
                return cityName.trim();
              }
              return null;
            })
            .filter((city: string | null): city is string => city !== null && city !== '')
            .filter((city: string, index: number, self: string[]) => self.indexOf(city) === index)
            .sort();

          if (cities.length > 0) {
            return cities;
          }
        }
      } catch (err: any) {
      }
    }

    // Final fallback: Try direct Cities table
    const citiesTable = getTable('Cities');
    if (citiesTable) {
      try {
        const allCitiesRecords = await citiesTable.select().all();
        const matchingCities = allCitiesRecords
          .map((record: any) => {
            const cityName = record.fields['City'] || 
                            record.fields['City Name'] ||
                            record.get('City') || 
                            record.get('City Name') || '';
            return cityName && typeof cityName === 'string' && !cityName.startsWith('rec') ? cityName.trim() : null;
          })
          .filter((city: string | null): city is string => city !== null && city !== '')
          .filter((city: string, index: number, self: string[]) => self.indexOf(city) === index)
          .sort();

        return matchingCities;
      } catch (err) {
      }
    }

    return [];
  } catch (error: any) {
    // Error fetching cities for region
    return [];
  }
}

// Fetch service pricing for all artist types
export async function fetchServicePricing(): Promise<ServicePricing[]> {
  if (!baseInstance) return [];

  try {
    const servicesTable = getTable('Services Pricing');
    if (!servicesTable) return [];

    const records = await servicesTable.select({
      fields: ['Region', 'Artist Type', 'Category', 'Client Price', 'Hair & Makeup', 'Makeup Only', 'Hair Only']
    }).all();

    return records.map((record: any) => ({
      id: record.id,
      regionIds: record.get('Region') || [],
      artistType: record.get('Artist Type') || '',
      category: record.get('Category') || '',
      clientPrice: Number(record.get('Client Price')) || 0,
      hairAndMakeup: Number(record.get('Hair & Makeup')) || 0,
      makeupOnly: Number(record.get('Makeup Only')) || 0,
      hairOnly: Number(record.get('Hair Only')) || 0,
    }));
  } catch (error) {
    return [];
  }
}

// Fetch service pricing for specific region and artist type
export async function fetchArtistServicePricing(
  regionId: string, 
  artistType: ArtistType
): Promise<ServicePricing | null> {
  if (!baseInstance) return null;

  try {
    const servicesTable = getTable('Services Pricing');
    if (!servicesTable) return null;

    // Get all fields to properly match
    const allRecords = await servicesTable.select().all();
    
    // Filter records that match the region and artist type
    const matchingRecords = allRecords.filter((record: any) => {
      const recordRegions = record.get('Region') || [];
      const recordArtistType = record.get('Artist Type') || record.get('Tier Name (from Tier)');
      const category = record.get('Category') || '';
      
      // Check if region matches (can be array of region IDs or names)
      const regionMatches = Array.isArray(recordRegions)
        ? recordRegions.some((r: any) => {
            const rId = typeof r === 'string' ? r : r?.id || r;
            return rId === regionId || r === record.get('Name');
          })
        : recordRegions === regionId;
      
      // Check artist type - try multiple field variations
      const artistTypeMatches = 
        recordArtistType === artistType ||
        recordArtistType === artistType.charAt(0).toUpperCase() + artistType.slice(1) ||
        (Array.isArray(recordArtistType) && recordArtistType.includes(artistType));
      
      return regionMatches && artistTypeMatches;
    });

    if (matchingRecords.length === 0) {
      return null;
    }

    // Aggregate all matching records to get pricing
    let hairAndMakeup = 0;
    let makeupOnly = 0;
    let hairOnly = 0;
    let clientPrice = 0;

    matchingRecords.forEach((record: any) => {
      // Try different field name variations
      const fullServiceName = record.get('Full Service Name') || '';
      const recordClientPrice = Number(record.get('$ Client Price') || record.get('Client Price') || 0);
      const recordHairMakeup = Number(record.get('Hair & Makeup') || record.get('Hair and Makeup') || 0);
      const recordMakeupOnly = Number(record.get('Makeup Only') || 0);
      const recordHairOnly = Number(record.get('Hair Only') || 0);

      // Extract pricing from "Full Service Name" field if it contains pricing info
      if (fullServiceName) {
        // Try to extract price from patterns like "Hair & Makeup - $150"
        const priceMatch = fullServiceName.match(/\$(\d+)/);
        if (priceMatch && recordClientPrice === 0) {
          clientPrice = Math.max(clientPrice, Number(priceMatch[1]));
        }
      }

      // Use the highest price found
      if (recordHairMakeup > 0) hairAndMakeup = Math.max(hairAndMakeup, recordHairMakeup);
      if (recordMakeupOnly > 0) makeupOnly = Math.max(makeupOnly, recordMakeupOnly);
      if (recordHairOnly > 0) hairOnly = Math.max(hairOnly, recordHairOnly);
      if (recordClientPrice > 0) clientPrice = Math.max(clientPrice, recordClientPrice);
    });

    // If no specific prices found, use client price
    if (hairAndMakeup === 0 && makeupOnly === 0 && hairOnly === 0 && clientPrice > 0) {
      hairAndMakeup = clientPrice;
      makeupOnly = clientPrice;
      hairOnly = clientPrice;
    }

    return {
      id: matchingRecords[0].id,
      regionIds: [regionId],
      artistType,
      category: 'Party',
      clientPrice: clientPrice,
      hairAndMakeup: hairAndMakeup,
      makeupOnly: makeupOnly,
      hairOnly: hairOnly,
    };
  } catch (error: any) {
    return null;
  }
}

// Fetch base price for artist type in a region
export async function fetchArtistBasePrice(
  regionId: string, 
  artistType: ArtistType
): Promise<number> {
  const pricing = await fetchArtistServicePricing(regionId, artistType);
  return pricing?.clientPrice || 0;
}

// Fetch tiers for pricing based on number of people
export async function fetchTiersForRegion(
  regionId: string, 
  artistType: ArtistType
): Promise<Tier[]> {
  if (!baseInstance) return [];

  try {
    const tiersTable = getTable('Tiers');
    if (!tiersTable) return [];

    const formula = `AND(
      FIND('${regionId}', ARRAYJOIN({Region})) > 0,
      {Artist Type} = '${artistType}'
    )`;

    const records = await tiersTable.select({
      filterByFormula: formula,
      fields: ['Name', 'Min People', 'Max People', 'Price Per Person']
    }).all();

    return records.map((record: any) => ({
      id: record.id,
      name: record.get('Name') || '',
      minPeople: Number(record.get('Min People')) || 1,
      maxPeople: Number(record.get('Max People')) || 999,
      pricePerPerson: Number(record.get('Price Per Person')) || 0,
      regionId,
      artistType
    }));
  } catch (error) {
    return [];
  }
}

// Calculate price based on number of people and tiers
export async function calculateDynamicPrice(
  regionId: string,
  artistType: ArtistType,
  numberOfPeople: number
): Promise<number> {
  const tiers = await fetchTiersForRegion(regionId, artistType);
  
  if (tiers.length > 0) {
    const applicableTier = tiers.find(tier => 
      numberOfPeople >= tier.minPeople && numberOfPeople <= tier.maxPeople
    );
    
    if (applicableTier) {
      return applicableTier.pricePerPerson * numberOfPeople;
    }
  }
  
  // Fallback to base price if no tier found
  const basePrice = await fetchArtistBasePrice(regionId, artistType);
  return basePrice * numberOfPeople;
}

// Calculate service-specific price
export async function calculateServicePrice(
  regionId: string,
  artistType: ArtistType,
  serviceType: 'hairAndMakeup' | 'makeupOnly' | 'hairOnly',
  numberOfPeople: number
): Promise<number> {
  const pricing = await fetchArtistServicePricing(regionId, artistType);
  
  if (!pricing) {
    // Fallback to tier-based pricing
    return await calculateDynamicPrice(regionId, artistType, numberOfPeople);
  }
  
  // Get price per person for specific service type
  let pricePerPerson = 0;
  switch (serviceType) {
    case 'hairAndMakeup':
      pricePerPerson = pricing.hairAndMakeup || 0;
      break;
    case 'makeupOnly':
      pricePerPerson = pricing.makeupOnly || 0;
      break;
    case 'hairOnly':
      pricePerPerson = pricing.hairOnly || 0;
      break;
  }
  
  // If no specific price found, use client price
  if (pricePerPerson === 0) {
    pricePerPerson = pricing.clientPrice || 0;
  }
  
  return pricePerPerson * numberOfPeople;
}

export async function createClient(clientData: any): Promise<string> {
  if (!baseInstance) return '';

  try {
    const clientsTable = getTable('Clients');
    if (!clientsTable) return '';

    const records = await clientsTable.create([{ fields: clientData }]);
    return records[0].id;
  } catch (error) {
    throw error;
  }
}

export async function createAppointment(appointmentData: any): Promise<string> {
  if (!baseInstance) return '';

  try {
    const appointmentsTable = getTable('Appointments');
    if (!appointmentsTable) return '';

    const records = await appointmentsTable.create([{ fields: appointmentData }]);
    return records[0].id;
  } catch (error) {
    throw error;
  }
}

// Fetch client by email
export async function fetchClientByEmail(email: string): Promise<any | null> {
  if (!baseInstance) return null;

  try {
    const clientsTable = getTable('Clients');
    if (!clientsTable) return null;

    const records = await clientsTable.select({
      filterByFormula: `{Email} = '${email}'`
    }).all();

    if (records.length === 0) return null;

    const record = records[0];
    const clientData: any = { id: record.id };
    Object.keys(record.fields).forEach((fieldName) => {
      clientData[fieldName] = record.get(fieldName);
    });

    return clientData;
  } catch (error) {
    return null;
  }
}

// Fetch appointments for a client
export async function fetchClientAppointments(clientId: string): Promise<any[]> {
  if (!baseInstance) return [];

  try {
    const appointmentsTable = getTable('Appointments');
    if (!appointmentsTable) return [];

    const records = await appointmentsTable.select({
      filterByFormula: `FIND('${clientId}', ARRAYJOIN({Client})) > 0`
    }).all();

    return records.map((record: any) => {
      const appointmentData: any = { id: record.id };
      Object.keys(record.fields).forEach((fieldName) => {
        appointmentData[fieldName] = record.get(fieldName);
      });
      return appointmentData;
    });
  } catch (error) {
    return [];
  }
}