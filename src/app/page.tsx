'use client';

import React, { useState } from 'react';
import Stepper from '@/components/forms/Stepper';
import ArtistSelection from '@/components/forms/ArtistSelection';
import ServiceConfiguration from '@/components/forms/ServiceConfiguration';
import TimeSelection from '@/components/forms/TimeSelection';
import AddressForm from '@/components/forms/AddressForm';
import ContractReview from '@/components/forms/ContractReview';
import PaymentPage from '@/components/forms/PaymentPage';
import { BookingFormData } from './types';

const STEPS = [
  'Artist Selection',
  'Service Configuration',
  'Time Selection',
  'Address',
  'Contract Review',
  'Payment'
];

export default function HomePage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<Partial<BookingFormData>>({});

  const handleNext = (stepData: any) => {
    // Always merge new data with existing formData
    const updatedData = { ...formData, ...stepData };
    setFormData(updatedData);
    
    
    // Determine next step based on current step and data
    if (currentStep === 0 && stepData.fromArtistSelection) {
      // If coming from ArtistSelection and clicked "Edit Services", go to ServiceConfiguration
      setCurrentStep(1);
    } else if (currentStep === 0 && stepData.goToTimeSelection) {
      // If coming from ArtistSelection and clicked "Book Now", go directly to TimeSelection
      setCurrentStep(2);
    } else if (currentStep === 1 && stepData.fromServiceConfiguration) {
      // If coming from ServiceConfiguration and clicked "Book Now", go back to ArtistSelection
      setCurrentStep(0);
    } else if (currentStep === 1 && stepData.goToTimeSelection) {
      // If coming from ServiceConfiguration and clicked "Next", go to TimeSelection
      setCurrentStep(2);
    } else if (currentStep === 2 && stepData.address) {
      // After AddressForm, go to ContractReview
      setCurrentStep(4);
    } else {
      // Normal step progression
      setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1));
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  };

  const handleSubmit = (finalData: any) => {
    const completeData = { ...formData, ...finalData };
    setFormData(completeData);
    
    // Skip saving to Airtable if skipSave flag is set
    if (finalData.skipSave) {
    }
    
    // Move to payment step
    setCurrentStep(5);
  };

  const handlePaymentSuccess = () => {
    alert('Payment successful! Your booking has been confirmed.');
    // Reset form or redirect to success page
    setCurrentStep(0);
    setFormData({});
  };

  const renderStep = () => {
    switch (currentStep) {
      case 0:
        return (
          <ArtistSelection 
            onNext={handleNext} 
            initialData={formData} 
            onEditServices={() => handleNext({ fromArtistSelection: true })}
          />
        );
      case 1:
        return (
          <ServiceConfiguration
            onNext={handleNext}
            onBack={handleBack}
            initialData={formData}
            artistType={formData.artistType}
            regionId={formData.regionId}
          />
        );
      case 2:
        return (
          <TimeSelection
            onNext={handleNext}
            onBack={handleBack}
            initialData={formData}
          />
        );
      case 3:
        return (
          <AddressForm
            onNext={handleNext}
            onBack={handleBack}
            initialData={formData}
          />
        );
      case 4:
        return (
          <ContractReview
            formData={formData}
            onBack={handleBack}
            onSubmit={handleSubmit}
          />
        );
      case 5:
        return (
          <PaymentPage
            formData={formData}
            onBack={handleBack}
            onSuccess={handlePaymentSuccess}
          />
        );
      default:
        return <ArtistSelection onNext={handleNext} onEditServices={() => handleNext({ fromArtistSelection: true })} />;
    }
  };

  return (
    <main className="min-h-screen bg-black">
      {currentStep > 0 && (
        <div className="max-w-6xl mx-auto px-4 pt-8">
          <Stepper currentStep={currentStep} steps={STEPS} />
        </div>
      )}
      {renderStep()}
    </main>
  );
}