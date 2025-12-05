"use client";

import React, { useState, useEffect } from "react";
import { fetchRegionsWithAllFields } from "@/lib/airtable";
import { validatePostalCode } from "@/lib/utils";
import { Region } from "@/app/types";

interface AddressFormProps {
  onNext: (data: any) => void;
  onBack: () => void;
  initialData?: any;
}

const AddressForm: React.FC<AddressFormProps> = ({
  onNext,
  onBack,
  initialData,
}) => {
  const [regions, setRegions] = useState<Region[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<Region | null>(null);
  const [formData, setFormData] = useState({
    street: initialData?.address?.street || "",
    city: initialData?.address?.city || "",
    province: initialData?.address?.province || "",
    postalCode: initialData?.address?.postalCode || "",
    region: initialData?.address?.region || "Calgary",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const loadRegions = async () => {
      const regionsData = await fetchRegionsWithAllFields();
      setRegions(regionsData);

      // Use region from initialData (passed from ArtistSelection)
      let initialRegion: Region | null = null;

      // Priority 1: Use regionData if provided (has cities already loaded)
      if (initialData?.regionData) {
        initialRegion = initialData.regionData;
      }
      // Priority 2: Find by regionId
      else if (initialData?.regionId) {
        initialRegion =
          regionsData.find((r) => r.id === initialData.regionId) || null;
      }
      // Priority 3: Find by regionName
      else if (initialData?.regionName) {
        initialRegion =
          regionsData.find((r) => r.name === initialData.regionName) || null;
      }
      // Priority 4: Use formData region
      else if (formData.region) {
        initialRegion =
          regionsData.find((r) => r.name === formData.region) || null;
      }

      // Fallback to first region if none found
      if (!initialRegion && regionsData.length > 0) {
        initialRegion = regionsData[0];
      }

      setSelectedRegion(initialRegion);

      if (initialRegion) {
        setFormData((prev) => ({
          ...prev,
          province: initialRegion!.province,
          region: initialRegion!.name,
          city: initialData?.address?.city || initialRegion!.cities[0] || "",
        }));
      }
    };
    loadRegions();
  }, [initialData?.regionId, initialData?.regionName, initialData?.regionData]);

  const handleRegionChange = (regionName: string) => {
    const region = regions.find((r) => r.name === regionName);
    if (region) {
      setSelectedRegion(region);
      setFormData((prev) => ({
        ...prev,
        region: region.name,
        province: region.province,
        city: region.cities[0] || "",
      }));
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.street.trim()) {
      newErrors.street = "Street address is required";
    }

    if (!formData.city.trim()) {
      newErrors.city = "City is required";
    }

    if (!formData.postalCode.trim()) {
      newErrors.postalCode = "Postal code is required";
    } else if (!validatePostalCode(formData.postalCode)) {
      newErrors.postalCode = "Please enter a valid Canadian postal code";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (validateForm()) {
      onNext({
        address: formData,
        regionData: selectedRegion,
      });
    }
  };

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Address Information</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-gray-900 p-6 rounded-lg space-y-6">
            {/* Street Address */}
            <div>
              <label className="block text-lg font-medium mb-2">
                Street Address *
              </label>
              <input
                type="text"
                value={formData.street}
                onChange={(e) => handleChange("street", e.target.value)}
                className={`w-full bg-gray-800 border ${
                  errors.street ? "border-red-500" : "border-gray-700"
                } rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-white`}
                placeholder="Enter your street address"
              />
              {errors.street && (
                <p className="text-red-500 text-sm mt-1">{errors.street}</p>
              )}
            </div>

            {/* City */}
            <div>
              <label className="block text-lg font-medium mb-2">City *</label>
              <div className="relative">
                <select
                  id="city-select"
                  aria-label="Select City"
                  value={formData.city}
                  onChange={(e) => handleChange("city", e.target.value)}
                  className={`w-full bg-gray-800 border ${
                    errors.city ? "border-red-500" : "border-gray-700"
                  } rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-white appearance-none custom-scroll`}
                  required
                >
                  <option value="">Select City</option>
                  {selectedRegion?.cities
                    .filter((city: string) => city && !city.startsWith("rec")) // Filter out record IDs
                    .map((city: string, index: number) => (
                      <option key={index} value={city}>
                        {city}
                      </option>
                    ))}
                </select>
                <div className="absolute right-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
                  <svg
                    className="w-5 h-5 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>
              {selectedRegion && selectedRegion.cities.length === 0 && (
                <p className="text-yellow-400 text-sm mt-1">
                  No cities found for this region. Please contact support.
                </p>
              )}
              {errors.city && (
                <p className="text-red-500 text-sm mt-1">{errors.city}</p>
              )}
            </div>

            {/* Postal Code */}
            <div>
              <label className="block text-lg font-medium mb-2">
                Postal Code *
              </label>
              <input
                type="text"
                value={formData.postalCode}
                onChange={(e) =>
                  handleChange("postalCode", e.target.value.toUpperCase())
                }
                className={`w-full bg-gray-800 border ${
                  errors.postalCode ? "border-red-500" : "border-gray-700"
                } rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-white`}
                placeholder="A1A 1A1"
                maxLength={7}
              />
              {errors.postalCode && (
                <p className="text-red-500 text-sm mt-1">{errors.postalCode}</p>
              )}
            </div>

            {/* Province (Read-only) */}
            <div>
              <label className="block text-lg font-medium mb-2">Province</label>
              <input
                id="province-input"
                type="text"
                value={formData.province}
                readOnly
                aria-label="Province"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-gray-400"
              />
              <p className="text-sm text-gray-400 mt-1">
                Province is automatically set based on selected region
              </p>
            </div>
          </div>

          <div className="flex justify-between">
            <button
              type="button"
              onClick={onBack}
              className="bg-transparent border border-white text-white px-6 py-3 rounded-lg hover:bg-white hover:text-black transition-colors"
            >
              ← Back
            </button>
            <button
              type="submit"
              className="bg-white text-black px-8 py-3 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
            >
              Next →
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddressForm;
