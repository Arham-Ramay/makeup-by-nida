"use client";

import { ServicePerson } from "@/app/types";
import React, { useState, useEffect } from "react";

interface ServiceConfigurationProps {
  onNext: (data: any) => void;
  onBack: () => void;
  initialData?: any;
  artistType?: string;
  regionId?: string;
}

const ServiceConfiguration: React.FC<ServiceConfigurationProps> = ({
  onNext,
  onBack,
  initialData,
  artistType = "junior",
  regionId,
}) => {
  // Initialize with initialData or defaults
  const [numberOfPeople, setNumberOfPeople] = useState<number>(
    initialData?.numberOfPeople || 2
  );
  const [tempNumberOfPeople, setTempNumberOfPeople] = useState<string>(
    (initialData?.numberOfPeople || 2).toString()
  );

  // For single person (1)
  const [serviceType, setServiceType] = useState<string>("hair-and-makeup");
  const [needsExtensions, setNeedsExtensions] = useState<boolean>(false);
  const [needsJewelrySetting, setNeedsJewelrySetting] =
    useState<boolean>(false);

  // For multiple people (2+)
  const [everyoneNeedsBoth, setEveryoneNeedsBoth] = useState<boolean>(true);
  const [hairExtensionsCount, setHairExtensionsCount] = useState<number>(2);
  const [jewelrySettingCount, setJewelrySettingCount] = useState<number>(2);

  // Initialize form when component mounts or when initialData changes
  useEffect(() => {
    if (initialData) {
      // Always update numberOfPeople from initialData
      const newNumberOfPeople = initialData.numberOfPeople || 2;
      setNumberOfPeople(newNumberOfPeople);
      setTempNumberOfPeople(newNumberOfPeople.toString());

      if (initialData.services && initialData.services.length > 0) {
        if (newNumberOfPeople === 1) {
          // For single person
          const service = initialData.services[0];
          setServiceType(
            service.needsHairAndMakeup
              ? "hair-and-makeup"
              : service.needsMakeupOnly
              ? "makeup-only"
              : "hair-only"
          );
          setNeedsExtensions(service.needsExtensions || false);
          setNeedsJewelrySetting(service.needsJewelrySetting || false);
        } else {
          // For multiple people
          const hairAndMakeupCount = initialData.services.filter(
            (s: any) => s.needsHairAndMakeup
          ).length;
          setEveryoneNeedsBoth(hairAndMakeupCount === newNumberOfPeople);
          setHairExtensionsCount(
            initialData.hairExtensionsCount ||
              initialData.services.filter((s: any) => s.needsExtensions)
                .length ||
              2
          );
          setJewelrySettingCount(
            initialData.jewelrySettingCount ||
              initialData.services.filter((s: any) => s.needsJewelrySetting)
                .length ||
              2
          );
        }
      } else {
        // No services data, set defaults based on numberOfPeople
        if (newNumberOfPeople === 1) {
          setServiceType("hair-and-makeup");
          setNeedsExtensions(false);
          setNeedsJewelrySetting(false);
        } else {
          setEveryoneNeedsBoth(true);
          setHairExtensionsCount(initialData.hairExtensionsCount || 2);
          setJewelrySettingCount(initialData.jewelrySettingCount || 2);
        }
      }
    }
  }, [initialData]);

  // Update numberOfPeople when tempNumberOfPeople changes
  useEffect(() => {
    const newNumberOfPeople = parseInt(tempNumberOfPeople) || 1;
    if (newNumberOfPeople !== numberOfPeople) {
      setNumberOfPeople(newNumberOfPeople);

      // Reset form fields when number of people changes
      if (newNumberOfPeople === 1) {
        // Reset to single person defaults
        setServiceType("hair-and-makeup");
        setNeedsExtensions(false);
        setNeedsJewelrySetting(false);
      } else {
        // Reset to multiple people defaults
        setEveryoneNeedsBoth(true);
        setHairExtensionsCount(2);
        setJewelrySettingCount(2);
      }
    }
  }, [tempNumberOfPeople, numberOfPeople]);

  const handleNumberOfPeopleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setTempNumberOfPeople(e.target.value);
  };

  const handleBookNow = (e: React.FormEvent) => {
    e.preventDefault();

    let servicesData: ServicePerson[] = [];
    let hairAndMakeupCount = 0;
    let makeupOnlyCount = 0;
    let hairOnlyCount = 0;
    let extensionsCount = 0;
    let jewelryCount = 0;

    if (numberOfPeople === 1) {
      // Single person configuration
      servicesData = [
        {
          needsHairAndMakeup: serviceType === "hair-and-makeup",
          needsMakeupOnly: serviceType === "makeup-only",
          needsHairOnly: serviceType === "hair-only",
          needsExtensions: needsExtensions,
          needsJewelrySetting: needsJewelrySetting,
        },
      ];

      // Count services for single person
      if (serviceType === "hair-and-makeup") hairAndMakeupCount = 1;
      else if (serviceType === "makeup-only") makeupOnlyCount = 1;
      else if (serviceType === "hair-only") hairOnlyCount = 1;

      if (needsExtensions) extensionsCount = 1;
      if (needsJewelrySetting) jewelryCount = 1;
    } else {
      // Multiple people configuration
      hairAndMakeupCount = everyoneNeedsBoth ? numberOfPeople : 0;
      makeupOnlyCount = everyoneNeedsBoth ? 0 : numberOfPeople;

      // Create services array based on the configuration
      for (let i = 0; i < numberOfPeople; i++) {
        const needsExtensions = i < hairExtensionsCount;
        const needsJewelrySetting = i < jewelrySettingCount;

        servicesData.push({
          needsHairAndMakeup: everyoneNeedsBoth,
          needsMakeupOnly: !everyoneNeedsBoth,
          needsHairOnly: false,
          needsExtensions: needsExtensions,
          needsJewelrySetting: needsJewelrySetting,
        });
      }
    }

    onNext({
      fromServiceConfiguration: true,
      numberOfPeople,
      services: servicesData,
      artistType,
      regionId,
      hairExtensionsCount:
        numberOfPeople === 1 ? (needsExtensions ? 1 : 0) : hairExtensionsCount,
      jewelrySettingCount:
        numberOfPeople === 1
          ? needsJewelrySetting
            ? 1
            : 0
          : jewelrySettingCount,
      // For display in ArtistSelection
      hairAndMakeupCount: hairAndMakeupCount,
      makeupOnlyCount: makeupOnlyCount,
      hairOnlyCount: hairOnlyCount,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let servicesData: ServicePerson[] = [];
    let hairAndMakeupCount = 0;
    let makeupOnlyCount = 0;
    let hairOnlyCount = 0;

    if (numberOfPeople === 1) {
      // Single person configuration
      servicesData = [
        {
          needsHairAndMakeup: serviceType === "hair-and-makeup",
          needsMakeupOnly: serviceType === "makeup-only",
          needsHairOnly: serviceType === "hair-only",
          needsExtensions: needsExtensions,
          needsJewelrySetting: needsJewelrySetting,
        },
      ];

      // Count services for single person
      if (serviceType === "hair-and-makeup") hairAndMakeupCount = 1;
      else if (serviceType === "makeup-only") makeupOnlyCount = 1;
      else if (serviceType === "hair-only") hairOnlyCount = 1;
    } else {
      // Multiple people configuration
      hairAndMakeupCount = everyoneNeedsBoth ? numberOfPeople : 0;
      makeupOnlyCount = everyoneNeedsBoth ? 0 : numberOfPeople;

      for (let i = 0; i < numberOfPeople; i++) {
        const needsExtensions = i < hairExtensionsCount;
        const needsJewelrySetting = i < jewelrySettingCount;

        servicesData.push({
          needsHairAndMakeup: everyoneNeedsBoth,
          needsMakeupOnly: !everyoneNeedsBoth,
          needsHairOnly: false,
          needsExtensions: needsExtensions,
          needsJewelrySetting: needsJewelrySetting,
        });
      }
    }

    onNext({
      goToTimeSelection: true,
      numberOfPeople,
      services: servicesData,
      artistType,
      regionId,
      hairExtensionsCount:
        numberOfPeople === 1 ? (needsExtensions ? 1 : 0) : hairExtensionsCount,
      jewelrySettingCount:
        numberOfPeople === 1
          ? needsJewelrySetting
            ? 1
            : 0
          : jewelrySettingCount,
      // For display in ArtistSelection
      hairAndMakeupCount: hairAndMakeupCount,
      makeupOnlyCount: makeupOnlyCount,
      hairOnlyCount: hairOnlyCount,
    });
  };

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Service Configuration</h1>

        {/* Top Action Buttons */}
        <div className="flex justify-between items-center mb-8">
          <button
            type="button"
            onClick={onBack}
            className="bg-transparent border border-white text-white px-6 py-3 rounded-lg hover:bg-white hover:text-black transition-colors"
          >
            ← Back
          </button>
          <button
            type="button"
            onClick={handleBookNow}
            className="bg-white text-black px-6 py-3 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
          >
            Book now
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Number of People */}
          <div className="bg-gray-900 p-6 rounded-lg">
            <label className="block text-lg font-medium mb-4">
              How many people need our services? *
            </label>
            <input
              id="number-of-people-input"
              type="text"
              pattern="[0-9]*"
              aria-label="How many people need our services"
              value={tempNumberOfPeople}
              onChange={handleNumberOfPeopleChange}
              onInput={(e) => {
                const target = e.target as HTMLInputElement;
                target.value = target.value.replace(/[^0-9]/g, "");
              }}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-white"
              required
              min="1"
              max="20"
            />
            <p className="text-sm text-gray-400 mt-2">
              Enter the number of people (1-20)
            </p>
          </div>

          {/* Conditional Fields Based on Number of People */}
          {numberOfPeople === 1 ? (
            /* SINGLE PERSON FIELDS */
            <div className="space-y-8">
              {/* What service do you need? */}
              <div className="bg-gray-900 p-6 rounded-lg">
                <label className="block text-lg font-medium mb-4">
                  What service do you need? *
                </label>
                <div className="space-y-3">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="service-type"
                      value="hair-and-makeup"
                      checked={serviceType === "hair-and-makeup"}
                      onChange={(e) => setServiceType(e.target.value)}
                      className="mr-3 w-5 h-5"
                    />
                    <span>Both Hair and Makeup</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="service-type"
                      value="makeup-only"
                      checked={serviceType === "makeup-only"}
                      onChange={(e) => setServiceType(e.target.value)}
                      className="mr-3 w-5 h-5"
                    />
                    <span>Makeup Only</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="service-type"
                      value="hair-only"
                      checked={serviceType === "hair-only"}
                      onChange={(e) => setServiceType(e.target.value)}
                      className="mr-3 w-5 h-5"
                    />
                    <span>Hair Only</span>
                  </label>
                </div>
              </div>

              {/* Hair Extensions */}
              <div className="bg-gray-900 p-6 rounded-lg">
                <label className="block text-lg font-medium mb-4">
                  Do you need hair extensions installed? *
                  <p className="text-sm text-gray-400 mt-1 font-normal">
                    We do not provide the hair extensions. You must have your
                    own pair.
                  </p>
                </label>
                <div className="flex space-x-6">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="extensions"
                      checked={needsExtensions}
                      onChange={() => setNeedsExtensions(true)}
                      className="mr-3 w-5 h-5"
                    />
                    <span>Yes</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="extensions"
                      checked={!needsExtensions}
                      onChange={() => setNeedsExtensions(false)}
                      className="mr-3 w-5 h-5"
                    />
                    <span>No</span>
                  </label>
                </div>
              </div>

              {/* Jewelry Setting */}
              <div className="bg-gray-900 p-6 rounded-lg">
                <label className="block text-lg font-medium mb-4">
                  Do you need Jewelry/Dupatta/Hijab Setting? *
                </label>
                <div className="flex space-x-6">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="jewelry"
                      checked={needsJewelrySetting}
                      onChange={() => setNeedsJewelrySetting(true)}
                      className="mr-3 w-5 h-5"
                    />
                    <span>Yes</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="jewelry"
                      checked={!needsJewelrySetting}
                      onChange={() => setNeedsJewelrySetting(false)}
                      className="mr-3 w-5 h-5"
                    />
                    <span>No</span>
                  </label>
                </div>
              </div>
            </div>
          ) : (
            /* MULTIPLE PEOPLE FIELDS (2+) */
            <div className="space-y-8">
              {/* Does everyone need both hair AND makeup? */}
              <div className="bg-gray-900 p-6 rounded-lg">
                <label className="block text-lg font-medium mb-4">
                  Does everyone need both hair AND makeup? *
                  <p className="text-sm text-gray-400 mt-1 font-normal">
                    Choose No if some people need only makeup, or only hair.
                  </p>
                </label>
                <div className="flex space-x-6">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="everyone-needs-both"
                      checked={everyoneNeedsBoth}
                      onChange={() => setEveryoneNeedsBoth(true)}
                      className="mr-3 w-5 h-5"
                    />
                    <span>Yes</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="everyone-needs-both"
                      checked={!everyoneNeedsBoth}
                      onChange={() => setEveryoneNeedsBoth(false)}
                      className="mr-3 w-5 h-5"
                    />
                    <span>No</span>
                  </label>
                </div>
              </div>

              {/* How many people need hair extensions installed? */}
              <div className="bg-gray-900 p-6 rounded-lg">
                <label className="block text-lg font-medium mb-4">
                  How many people need hair extensions installed? *
                  <p className="text-sm text-gray-400 mt-1 font-normal">
                    We do not provide the hair extensions. You must have your
                    own pair.
                  </p>
                </label>
                <input
                  id="hair-extensions-input"
                  type="number"
                  min="0"
                  max={numberOfPeople}
                  aria-label="How many people need hair extensions installed"
                  value={hairExtensionsCount}
                  onChange={(e) =>
                    setHairExtensionsCount(parseInt(e.target.value) || 0)
                  }
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-white"
                />
                <p className="text-sm text-gray-400 mt-2">
                  Enter a number between 0 and {numberOfPeople}
                </p>
              </div>

              {/* How many people need Jewelry/Dupatta/Hijab Setting? */}
              <div className="bg-gray-900 p-6 rounded-lg">
                <label className="block text-lg font-medium mb-4">
                  How many people need Jewelry/Dupatta/Hijab Setting? *
                </label>
                <input
                  id="jewelry-setting-input"
                  type="number"
                  min="0"
                  max={numberOfPeople}
                  aria-label="How many people need Jewelry/Dupatta/Hijab Setting"
                  value={jewelrySettingCount}
                  onChange={(e) =>
                    setJewelrySettingCount(parseInt(e.target.value) || 0)
                  }
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-white"
                />
                <p className="text-sm text-gray-400 mt-2">
                  Enter a number between 0 and {numberOfPeople}
                </p>
              </div>
            </div>
          )}

          {/* Instruction Text */}
          <div className="text-center text-gray-400 text-sm py-4">
            Scroll up and click "Book now" to view updated price.
          </div>
        </form>
      </div>
    </div>
  );
};

export default ServiceConfiguration;
