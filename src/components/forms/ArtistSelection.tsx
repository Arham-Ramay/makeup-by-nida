'use client';

import React, { useState, useEffect } from 'react';
import { fetchRegionsWithAllFields, fetchArtistServicePricing } from '@/lib/airtable';
import { formatCurrency } from '@/lib/utils';
import { ArtistType, Region } from '@/app/types';

interface ArtistSelectionProps {
  onNext: (data: any) => void;
  initialData?: any;
  onEditServices?: () => void;
}

const ArtistSelection: React.FC<ArtistSelectionProps> = ({ 
  onNext, 
  initialData,
  onEditServices 
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(
    initialData?.selectedDate || new Date().toISOString().split('T')[0]
  );
  const [selectedArtist, setSelectedArtist] = useState<ArtistType>(
    initialData?.artistType || 'junior'
  );
  const [numberOfPeople, setNumberOfPeople] = useState<number>(
    initialData?.numberOfPeople || 2
  );
  const [regions, setRegions] = useState<Region[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<Region | null>(null);
  const [artistPricing, setArtistPricing] = useState<Record<ArtistType, any>>({
    junior: { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 },
    senior: { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 },
    lead: { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 },
    'only-lead': { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // Fetch all regions
        const regionsData = await fetchRegionsWithAllFields();
        setRegions(regionsData);
        
        // Use initial region or default to first region
        let regionToUse: Region | null = null;
        
        // Try to find by regionId first
        if (initialData?.regionId) {
          regionToUse = regionsData.find(r => r.id === initialData.regionId) || null;
        }
        
        // If not found by ID, try by name
        if (!regionToUse && initialData?.regionName) {
          regionToUse = regionsData.find(r => r.name === initialData.regionName) || null;
        }
        
        // If still not found, use first region or null
        if (!regionToUse && regionsData.length > 0) {
          regionToUse = regionsData[0];
        }
        
        setSelectedRegion(regionToUse);
        
        if (regionToUse) {
          // Fetch pricing for all artist types
          const pricing: Record<ArtistType, any> = {
            junior: { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 },
            senior: { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 },
            lead: { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 },
            'only-lead': { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 }
          };
          
          for (const type of ['junior', 'senior', 'lead', 'only-lead'] as ArtistType[]) {
            const servicePricing = await fetchArtistServicePricing(regionToUse.id, type);
            if (servicePricing) {
              pricing[type] = {
                hairAndMakeup: servicePricing.hairAndMakeup || 0,
                makeupOnly: servicePricing.makeupOnly || 0,
                hairOnly: servicePricing.hairOnly || 0,
              };
            }
          }
          
          setArtistPricing(pricing);
        }
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [initialData?.regionId, initialData?.regionName]);

  const handleRegionChange = async (regionName: string) => {
    const region = regions.find(r => r.name === regionName);
    if (region) {
      setSelectedRegion(region);
      setLoading(true);
      // Reload pricing for the new region
      try {
        const pricing: Record<ArtistType, any> = {
          junior: { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 },
          senior: { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 },
          lead: { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 },
          'only-lead': { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 }
        };
        
        for (const type of ['junior', 'senior', 'lead', 'only-lead'] as ArtistType[]) {
          const servicePricing = await fetchArtistServicePricing(region.id, type);
          if (servicePricing) {
            pricing[type] = {
              hairAndMakeup: servicePricing.hairAndMakeup || servicePricing.clientPrice || 0,
              makeupOnly: servicePricing.makeupOnly || 0,
              hairOnly: servicePricing.hairOnly || 0,
            };
          }
        }
        
        setArtistPricing(pricing);
      } catch (error) {
        console.error('Error loading pricing:', error);
      } finally {
        setLoading(false);
      }
    }
  };

  const calculatePackagePrice = (artistType: ArtistType) => {
    // Get service counts from initialData
    const hairAndMakeupCount = initialData?.hairAndMakeupCount || 0;
    const makeupOnlyCount = initialData?.makeupOnlyCount || 0;
    const hairOnlyCount = initialData?.hairOnlyCount || 0;
    const extensionsCount = initialData?.hairExtensionsCount ?? 2;
    const jewelryCount = initialData?.jewelrySettingCount ?? 2;
    
    // Get pricing for this artist type
    const pricing = artistPricing[artistType] || { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 };
    
    // Calculate base price
    const basePrice = 
      (hairAndMakeupCount * pricing.hairAndMakeup) +
      (makeupOnlyCount * pricing.makeupOnly) +
      (hairOnlyCount * pricing.hairOnly);
    
    // Get additional fees from region
    const travelFee = selectedRegion?.pricingRollup.travelFee || 0;
    const extensionsFee = extensionsCount * (selectedRegion?.pricingRollup.hairExtensions || 0);
    const jewelryFee = jewelryCount * (selectedRegion?.pricingRollup.jewelrySetting || 0);
    
    const subtotal = basePrice + travelFee + extensionsFee + jewelryFee;
    const tax = subtotal * (selectedRegion?.taxRate || 0);
    const total = subtotal + tax;
    
    return { 
      basePrice, 
      travelFee, 
      extensionsFee, 
      jewelryFee,
      subtotal, 
      tax, 
      total 
    };
  };

  const handleBookNow = (e: React.FormEvent) => {
    e.preventDefault();
    
    const selectedPrice = calculatePackagePrice(selectedArtist);
    
    onNext({
      selectedDate,
      artistType: selectedArtist,
      numberOfPeople,
      regionId: selectedRegion?.id,
      regionName: selectedRegion?.name,
      basePrice: selectedPrice.basePrice,
      taxRate: selectedRegion?.taxRate || 0,
      taxName: selectedRegion?.taxName || '',
      travelFee: selectedRegion?.pricingRollup.travelFee || 0,
      hairExtensionsCount: initialData?.hairExtensionsCount ?? 2,
      jewelrySettingCount: initialData?.jewelrySettingCount ?? 2,
      services: initialData?.services || [],
      // Pass service counts for display
      hairAndMakeupCount: initialData?.hairAndMakeupCount || 0,
      makeupOnlyCount: initialData?.makeupOnlyCount || 0,
      hairOnlyCount: initialData?.hairOnlyCount || 0,
      goToTimeSelection: true
    });
  };

  const handleEditServicesClick = () => {
    if (onEditServices) {
      onEditServices();
    } else {
      onNext({
        fromArtistSelection: true,
        selectedDate,
        artistType: selectedArtist,
        numberOfPeople,
        regionId: selectedRegion?.id,
        regionName: selectedRegion?.name,
        // Pass existing service data
        services: initialData?.services,
        hairExtensionsCount: initialData?.hairExtensionsCount ?? 2,
        jewelrySettingCount: initialData?.jewelrySettingCount ?? 2,
        hairAndMakeupCount: initialData?.hairAndMakeupCount || 0,
        makeupOnlyCount: initialData?.makeupOnlyCount || 0,
        hairOnlyCount: initialData?.hairOnlyCount || 0,
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div>
          <p className="mt-4">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        {/* Region Selection */}
        <div className="mb-6">
          <label className="block text-lg font-medium mb-2">
            Select Region *
          </label>
          <div className="relative">
            <select
              value={selectedRegion?.name || ''}
              onChange={(e) => handleRegionChange(e.target.value)}
              className="w-full bg-gray-800 border border-blue-500 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
              required
              style={{ maxHeight: '200px', overflowY: 'auto' }}
            >
              <option value="">Select Region</option>
              {regions.map((region) => (
                <option key={region.id} value={region.name}>
                  {region.name}
                </option>
              ))}
            </select>
            <div className="absolute right-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
          {selectedRegion && (
            <p className="text-sm text-gray-400 mt-2">
              Province: {selectedRegion.province} • Tax: {(selectedRegion.taxRate * 100).toFixed(0)}% {selectedRegion.taxName}
            </p>
          )}
        </div>

        <h1 className="text-3xl font-bold mb-2">Services requested on: *</h1>
        
        {/* Date Selection */}
        <div className="mb-8">
          <div className="inline-block border-b-2 border-blue-500 pb-2">
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-white text-lg py-2 focus:outline-none cursor-pointer"
                min={new Date().toISOString().split('T')[0]}
                required
              />
              <svg className="w-5 h-5 text-gray-400 cursor-pointer" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
          <p className="text-sm text-gray-400 mt-2">Click on the calendar icon above to choose a different date.</p>
        </div>

        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-2">Good news! We're available!</h2>
          <p className="text-gray-400">You may choose one of the following packages:</p>
        </div>

        <form onSubmit={handleBookNow}>
          {/* Artist Packages in Column Layout */}
          <div className="space-y-6 mb-8">
            {(['junior', 'senior'] as ArtistType[]).map((type) => {
              const priceBreakdown = calculatePackagePrice(type);
              const isSelected = selectedArtist === type;
              
              // Get service counts from initialData
              const hairAndMakeupCount = initialData?.hairAndMakeupCount || 0;
              const makeupOnlyCount = initialData?.makeupOnlyCount || 0;
              const hairOnlyCount = initialData?.hairOnlyCount || 0;
              const extensionsCount = initialData?.hairExtensionsCount ?? 2;
              const jewelryCount = initialData?.jewelrySettingCount ?? 2;
              
              // Get pricing for this artist type
              const pricing = artistPricing[type] || { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 };
              
              return (
                <div
                  key={type}
                  className={`border-2 rounded-xl p-6 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-white bg-gray-900'
                      : 'border-gray-700 hover:border-gray-500'
                  }`}
                  onClick={() => setSelectedArtist(type)}
                >
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-2xl font-bold">
                      {type.charAt(0).toUpperCase() + type.slice(1)} Artist - {formatCurrency(priceBreakdown.total)}
                    </h3>
                    <div className="flex items-center">
                      <div
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                          isSelected
                            ? 'bg-white border-white'
                            : 'border-gray-400'
                        }`}
                      >
                        {isSelected && (
                          <div className="w-2 h-2 bg-black rounded-full"></div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 mb-6">
                    {hairAndMakeupCount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-300">Hair and makeup x {hairAndMakeupCount}</span>
                        <span>
                          {formatCurrency(pricing.hairAndMakeup)} x {hairAndMakeupCount} = {formatCurrency(pricing.hairAndMakeup * hairAndMakeupCount)}
                        </span>
                      </div>
                    )}
                    {makeupOnlyCount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-300">Makeup only x {makeupOnlyCount}</span>
                        <span>
                          {formatCurrency(pricing.makeupOnly)} x {makeupOnlyCount} = {formatCurrency(pricing.makeupOnly * makeupOnlyCount)}
                        </span>
                      </div>
                    )}
                    {hairOnlyCount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-300">Hair only x {hairOnlyCount}</span>
                        <span>
                          {formatCurrency(pricing.hairOnly)} x {hairOnlyCount} = {formatCurrency(pricing.hairOnly * hairOnlyCount)}
                        </span>
                      </div>
                    )}
                    {extensionsCount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-300">Hair extensions installation x {extensionsCount}</span>
                        <span>
                          {formatCurrency(selectedRegion?.pricingRollup.hairExtensions || 0)} x {extensionsCount} = {formatCurrency((selectedRegion?.pricingRollup.hairExtensions || 0) * extensionsCount)}
                        </span>
                      </div>
                    )}
                    {jewelryCount > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-300">Jewelry/Veil/Dupatta Setting x {jewelryCount}</span>
                        <span>
                          {formatCurrency(selectedRegion?.pricingRollup.jewelrySetting || 0)} x {jewelryCount} = {formatCurrency((selectedRegion?.pricingRollup.jewelrySetting || 0) * jewelryCount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-gray-300">Travel fee ({selectedRegion?.name}):</span>
                      <span>{formatCurrency(priceBreakdown.travelFee)}</span>
                    </div>
                    <div className="text-gray-400 text-sm">
                      Lashes included with all makeup services
                    </div>
                  </div>

                  <div className="border-t border-gray-700 pt-4">
                    <div className="flex justify-between text-lg">
                      <span>Subtotal:</span>
                      <span>{formatCurrency(priceBreakdown.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold mt-2">
                      <span>Total (with {selectedRegion?.taxRate ? (selectedRegion.taxRate * 100).toFixed(0) : 0}% {selectedRegion?.taxName || ''}):</span>
                      <span>{formatCurrency(priceBreakdown.total)}</span>
                    </div>
                  </div>

                  <p className="text-gray-400 text-sm mt-4">
                    {type === 'junior' && 'All junior artists have between 1-5 years of experience'}
                    {type === 'senior' && 'All senior artists have 5+ years of experience'}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Lead Artist Cards */}
          {(['lead', 'only-lead'] as ArtistType[]).map((type) => {
            const priceBreakdown = calculatePackagePrice(type);
            const pricing = artistPricing[type] || { hairAndMakeup: 0, makeupOnly: 0, hairOnly: 0 };
            const hairAndMakeupCount = initialData?.hairAndMakeupCount || 0;
            
            return (
              <div key={type} className="mb-8 border-2 border-gray-700 rounded-xl p-6 opacity-60">
                <h3 className="text-2xl font-bold mb-4">
                  {type === 'lead' ? 'Lead Artist' : 'Only Lead Artist'} - {formatCurrency(pricing.hairAndMakeup * hairAndMakeupCount + priceBreakdown.travelFee + priceBreakdown.tax)}
                </h3>
                <div className="text-center py-4">
                  <span className="text-red-400 font-semibold">(NOT AVAILABLE)</span>
                </div>
              </div>
            );
          })}

          {/* Region Info */}
          {selectedRegion && (
            <div className="mb-8 p-4 bg-gray-900 rounded-lg text-center">
              <p className="text-gray-300">
                Selected Region: <span className="font-semibold text-white">{selectedRegion.name}</span> • 
                Province: <span className="font-semibold text-white">{selectedRegion.province}</span> • 
                Tax: <span className="font-semibold text-white">{(selectedRegion.taxRate * 100).toFixed(0)}% {selectedRegion.taxName}</span>
              </p>
            </div>
          )}

          {/* Top Action Buttons */}
          <div className="flex justify-between items-center mb-8">
            <button
              type="button"
              onClick={handleEditServicesClick}
              className="bg-transparent border border-white text-white px-6 py-3 rounded-lg hover:bg-white hover:text-black transition-colors"
            >
              Edit (Add/Remove) Services
            </button>
            <button
              type="submit"
              className="bg-white text-black px-6 py-3 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
            >
              Book now
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ArtistSelection;