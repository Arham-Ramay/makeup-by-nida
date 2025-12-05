"use client";

import React, { useState, useEffect } from "react";
import { calculatePrice, formatCurrency, formatDate } from "@/lib/utils";
import {
  fetchArtistServicePricing,
  fetchRegionsWithAllFields,
  fetchClientByEmail,
  fetchClientAppointments,
} from "@/lib/airtable";
import { BookingFormData } from "@/app/types";
import SignatureCanvas from "./SignatureCanvas";

interface ContractReviewProps {
  formData: Partial<BookingFormData>;
  onBack: () => void;
  onSubmit: (data: any) => void;
}

const ContractReview: React.FC<ContractReviewProps> = ({
  formData,
  onBack,
  onSubmit,
}) => {
  const [clientInfo, setClientInfo] = useState<any>(null);
  const [clientAppointments, setClientAppointments] = useState<any[]>([]);
  const [signature, setSignature] = useState("");
  const [signatureType, setSignatureType] = useState<"canvas" | "text">(
    "canvas"
  );
  const [textSignature, setTextSignature] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [artistPricing, setArtistPricing] = useState<{
    hairAndMakeup: number;
    makeupOnly: number;
    hairOnly: number;
  }>({
    hairAndMakeup: 0,
    makeupOnly: 0,
    hairOnly: 0,
  });
  const [regionPricing, setRegionPricing] = useState<{
    hairExtensions: number;
    jewelrySetting: number;
    travelFee: number;
    earlyFee: number;
  }>({
    hairExtensions: 0,
    jewelrySetting: 0,
    travelFee: 0,
    earlyFee: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // Auto-fetch client hammadnaseem@gmail.com (non-blocking)
        fetchClientByEmail("hammadnaseem@gmail.com")
          .then((client: any) => {
            if (client) {
              setClientInfo(client);
              return fetchClientAppointments(client.id);
            }
            return [];
          })
          .then((appointments: any[]) => {
            if (appointments && appointments.length > 0) {
              setClientAppointments(appointments);
            }
          })

        // Load artist pricing
        if (formData.artistType && formData.regionId) {
          try {
            const pricing = await fetchArtistServicePricing(
              formData.regionId,
              formData.artistType
            );
            if (pricing) {
              setArtistPricing({
                hairAndMakeup: pricing.hairAndMakeup || 0,
                makeupOnly: pricing.makeupOnly || 0,
                hairOnly: pricing.hairOnly || 0,
              });
            } else {
              setArtistPricing({
                hairAndMakeup: 0,
                makeupOnly: 0,
                hairOnly: 0,
              });
            }
          } catch (err) {
            setArtistPricing({
              hairAndMakeup: 0,
              makeupOnly: 0,
              hairOnly: 0,
            });
          }
        } else {
          setArtistPricing({
            hairAndMakeup: 0,
            makeupOnly: 0,
            hairOnly: 0,
          });
        }

        // Load region pricing for additional fees
        if (formData.regionId) {
          try {
            const regions = await fetchRegionsWithAllFields();
            const region = regions.find((r) => r.id === formData.regionId);
            if (region) {
              setRegionPricing({
                hairExtensions: region.pricingRollup.hairExtensions || 0,
                jewelrySetting: region.pricingRollup.jewelrySetting || 0,
                travelFee: region.pricingRollup.travelFee || 0,
                earlyFee: region.pricingRollup.earlyFee || 0,
              });
            } else {
              setRegionPricing({
                hairExtensions: 0,
                jewelrySetting: 0,
                travelFee: 0,
                earlyFee: 0,
              });
            }
          } catch (err) {
            setRegionPricing({
              hairExtensions: 0,
              jewelrySetting: 0,
              travelFee: 0,
              earlyFee: 0,
            });
          }
        } else {
          setRegionPricing({
            hairExtensions: 0,
            jewelrySetting: 0,
            travelFee: 0,
            earlyFee: 0,
          });
        }
      } catch (error) {
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [formData.artistType, formData.regionId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const finalSignature =
      signatureType === "canvas" ? signature : textSignature;

    if (!agreedToTerms || !finalSignature.trim()) {
      alert("Please agree to terms and provide signature");
      return;
    }

    // Skip saving to Airtable - go directly to payment
    onSubmit({
      clientInfo,
      signature: finalSignature,
      signatureType,
      agreedToTerms,
      clientId: clientInfo?.id,
      formData,
      total,
      deposit,
      skipSave: true, // Don't save to Airtable
    });
  };

  // Calculate service totals from services array
  const calculateServiceTotals = () => {
    const services = formData.services || [];
    let hairAndMakeupCount = 0;
    let makeupOnlyCount = 0;
    let hairOnlyCount = 0;
    let extensionsCount = 0;
    let jewelryCount = 0;

    services.forEach((service) => {
      if (service.needsHairAndMakeup) hairAndMakeupCount++;
      if (service.needsMakeupOnly) makeupOnlyCount++;
      if (service.needsHairOnly) hairOnlyCount++;
      if (service.needsExtensions) extensionsCount++;
      if (service.needsJewelrySetting) jewelryCount++;
    });

    return {
      hairAndMakeupCount,
      makeupOnlyCount,
      hairOnlyCount,
      extensionsCount,
      jewelryCount,
    };
  };

  const serviceTotals = calculateServiceTotals();

  // Calculate individual service totals
  const hairAndMakeupTotal =
    serviceTotals.hairAndMakeupCount * (artistPricing.hairAndMakeup || 0);
  const makeupOnlyTotal =
    serviceTotals.makeupOnlyCount * (artistPricing.makeupOnly || 0);
  const hairOnlyTotal =
    serviceTotals.hairOnlyCount * (artistPricing.hairOnly || 0);
  const extensionsTotal =
    serviceTotals.extensionsCount * (regionPricing.hairExtensions || 0);
  const jewelryTotal =
    serviceTotals.jewelryCount * (regionPricing.jewelrySetting || 0);
  const additionalArtistFee =
    ((formData as any).numberOfArtists || 1) > 1
      ? (((formData as any).numberOfArtists || 1) - 1) * 30
      : 0;
  const earlyFee = (formData as any).isEarlyMorning
    ? regionPricing.earlyFee || 50
    : 0;

  const subtotal =
    hairAndMakeupTotal +
    makeupOnlyTotal +
    hairOnlyTotal +
    extensionsTotal +
    jewelryTotal +
    (regionPricing?.travelFee || 0) +
    additionalArtistFee +
    earlyFee;
  const tax = subtotal * (formData.taxRate || 0);
  const total = subtotal + tax;
  const deposit = total * 0.5;

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {loading && (
          <div className="mb-4 p-4 bg-blue-900/20 border border-blue-500 rounded-lg">
            <p className="text-blue-400 flex items-center gap-2">
              <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-400"></span>
              Loading contract details...
            </p>
          </div>
        )}
        <h1 className="text-3xl font-bold mb-4">
          Your contract to book our services is ready!
        </h1>
        <p className="mb-8 text-gray-300">
          Please sign after reviewing the details below. Once the contract is
          signed and submitted, a PDF copy will be emailed to you.
        </p>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Client Information - Hidden, only used internally */}

          {/* Client and Appointment Details */}
          <div className="bg-gray-900 p-6 rounded-lg space-y-3">
            <div>
              <span className="text-gray-400">Client:</span>
              <span className="ml-2 font-semibold">
                {clientInfo?.Name || clientInfo?.name || "Not provided"}
              </span>
            </div>
            <div>
              <span className="text-gray-400">Get Ready Address:</span>
              <span className="ml-2">
                {formData.address?.street || "TBD"}, {formData.address?.city},{" "}
                {formData.address?.province}, {formData.address?.postalCode}
              </span>
            </div>
            <div>
              <span className="text-gray-400">Date of Service:</span>
              <span className="ml-2">
                {formData.selectedDate
                  ? formatDate(formData.selectedDate)
                  : "Not selected"}
              </span>
            </div>
            <div>
              <span className="text-gray-400">Start Time:</span>
              <span className="ml-2">
                {(formData as any).startTime || "Not calculated"}
              </span>
            </div>
            <div>
              <span className="text-gray-400">Get Ready time:</span>
              <span className="ml-2">
                {formData.finishByTime ||
                  (formData as any).appointmentTimeRange?.split(" - ")[1] ||
                  "Not selected"}
              </span>
            </div>
          </div>

          {/* Services & Pricing */}
          <div className="bg-gray-900 p-6 rounded-lg">
            <h2 className="text-xl font-semibold mb-6">Services & Pricing:</h2>

            <div className="space-y-2">
              {serviceTotals.hairAndMakeupCount > 0 &&
                artistPricing?.hairAndMakeup > 0 && (
                  <div className="flex justify-between">
                    <span>
                      Hair and makeup x {serviceTotals.hairAndMakeupCount} (
                      {formatCurrency(artistPricing.hairAndMakeup)} x{" "}
                      {serviceTotals.hairAndMakeupCount}):
                    </span>
                    <span>{formatCurrency(hairAndMakeupTotal)}</span>
                  </div>
                )}
              {serviceTotals.makeupOnlyCount > 0 &&
                artistPricing?.makeupOnly > 0 && (
                  <div className="flex justify-between">
                    <span>
                      Makeup only x {serviceTotals.makeupOnlyCount} (
                      {formatCurrency(artistPricing.makeupOnly)} x{" "}
                      {serviceTotals.makeupOnlyCount}):
                    </span>
                    <span>{formatCurrency(makeupOnlyTotal)}</span>
                  </div>
                )}
              {serviceTotals.hairOnlyCount > 0 &&
                artistPricing?.hairOnly > 0 && (
                  <div className="flex justify-between">
                    <span>
                      Hair only x {serviceTotals.hairOnlyCount} (
                      {formatCurrency(artistPricing.hairOnly)} x{" "}
                      {serviceTotals.hairOnlyCount}):
                    </span>
                    <span>{formatCurrency(hairOnlyTotal)}</span>
                  </div>
                )}
              {serviceTotals.extensionsCount > 0 &&
                regionPricing?.hairExtensions > 0 && (
                  <div className="flex justify-between">
                    <span>
                      Hair extensions installation x{" "}
                      {serviceTotals.extensionsCount} (
                      {formatCurrency(regionPricing.hairExtensions)} x{" "}
                      {serviceTotals.extensionsCount}):
                    </span>
                    <span>{formatCurrency(extensionsTotal)}</span>
                  </div>
                )}
              {serviceTotals.jewelryCount > 0 &&
                regionPricing?.jewelrySetting > 0 && (
                  <div className="flex justify-between">
                    <span>
                      Jewelry/Veil/Dupatta Setting x{" "}
                      {serviceTotals.jewelryCount} (
                      {formatCurrency(regionPricing.jewelrySetting)} x{" "}
                      {serviceTotals.jewelryCount}):
                    </span>
                    <span>{formatCurrency(jewelryTotal)}</span>
                  </div>
                )}
              {additionalArtistFee > 0 && (
                <div className="flex justify-between">
                  <span>
                    Additional artist fee: {formatCurrency(30)} x{" "}
                    {((formData as any).numberOfArtists || 1) - 1} =
                  </span>
                  <span>{formatCurrency(additionalArtistFee)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>
                  Total {(formData as any).numberOfArtists || 1}{" "}
                  {formData.artistType || "junior"} artist
                  {((formData as any).numberOfArtists || 1) !== 1 ? "s" : ""}
                </span>
              </div>
              {regionPricing?.travelFee > 0 && (
                <div className="flex justify-between">
                  <span>
                    Travel fee (
                    {formData.address?.city || formData.regionName || "Region"}
                    ):
                  </span>
                  <span>{formatCurrency(regionPricing.travelFee)}</span>
                </div>
              )}
              {earlyFee > 0 && (
                <div className="flex justify-between">
                  <span>Early fee (start 6AM or before):</span>
                  <span>{formatCurrency(earlyFee)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Summary of Charges */}
          <div className="bg-gray-900 p-6 rounded-lg">
            <h2 className="text-xl font-semibold mb-6">Summary of Charges:</h2>

            <div className="space-y-3">
              <div className="flex justify-between text-lg">
                <span>Subtotal:</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-lg">
                <span>{formData.taxName || "GST"}:</span>
                <span>{formatCurrency(tax)}</span>
              </div>
              <div className="flex justify-between text-2xl font-bold mt-4 pt-4 border-t border-gray-700">
                <span>TOTAL:</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>
          </div>

          {/* Payment Information */}
          <div className="bg-gray-900 p-6 rounded-lg">
            <h2 className="text-xl font-semibold mb-6">Payment Information:</h2>

            <div className="space-y-3">
              <div className="flex justify-between">
                <span>Deposit required to confirm service (50%):</span>
                <span className="font-semibold">{formatCurrency(deposit)}</span>
              </div>
              <div className="flex justify-between">
                <span>Remainder 50% balance due:</span>
                <span>one day prior to appointment date.</span>
              </div>
            </div>
          </div>

          {/* Terms & Conditions */}
          <div className="bg-gray-900 p-6 rounded-lg">
            <h2 className="text-xl font-semibold mb-6">Terms & Conditions</h2>

            <div className="space-y-4 text-sm text-gray-300">
              <p>
                • For cancellations within 7 days of service, the deposit is
                non-refundable and non-transferable to a future date.
              </p>
              <p>
                • For cancellations or postponements with at least 7 days
                notice, the deposit is non-refundable but is transferable to a
                future date.
              </p>
              <p>
                • No changes to services booked will be made 3 days prior to the
                appointment, as all artist schedules will already be made.
              </p>
              <p>
                • The remainder 50% balance is due one day prior to appointment
                date.
              </p>
              <p>
                • For groups of more than 2 people, we will provide a schedule
                in advance with set times for each client. Clients will have to
                follow the schedule to get the party ready on time.
              </p>
              <p>
                • If client is delayed and the team has to wait beyond agreed
                upon start time, a charge $15 per 15 minutes will be added to
                the final invoice. This will compensate for the artist's time.
              </p>
            </div>

            <div className="mt-6 space-y-4">
              <label className="flex items-start">
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mr-3 mt-1"
                  required
                />
                <span>I have read and agree to the Terms & Conditions *</span>
              </label>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Signature *
                </label>
                <div className="mb-4">
                  <div className="flex gap-4 mb-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="signatureType"
                        value="canvas"
                        checked={signatureType === "canvas"}
                        onChange={() => setSignatureType("canvas")}
                        className="w-4 h-4"
                      />
                      <span>Draw Signature</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="signatureType"
                        value="text"
                        checked={signatureType === "text"}
                        onChange={() => setSignatureType("text")}
                        className="w-4 h-4"
                      />
                      <span>Type Name</span>
                    </label>
                  </div>

                  {signatureType === "canvas" ? (
                    <SignatureCanvas
                      onSignatureChange={setSignature}
                      initialSignature={signature}
                    />
                  ) : (
                    <input
                      type="text"
                      value={textSignature}
                      onChange={(e) => setTextSignature(e.target.value)}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white"
                      placeholder="Type your full name to sign"
                      required
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Buttons */}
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
              Proceed to Payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ContractReview;
