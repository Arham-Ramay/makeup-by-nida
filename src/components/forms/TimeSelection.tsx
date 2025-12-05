'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { TIME_SLOTS } from '@/lib/constants';

interface TimeSelectionProps {
  onNext: (data: any) => void;
  onBack: () => void;
  initialData?: any;
}

const TimeSelection: React.FC<TimeSelectionProps> = ({ onNext, onBack, initialData }) => {
  const [startTime, setStartTime] = useState<string>(
    initialData?.startTime || '06:00 AM'
  );
  const [numberOfArtists, setNumberOfArtists] = useState<number>(
    initialData?.numberOfArtists || 1
  );

  // Calculate service duration based on services
  const serviceDuration = useMemo(() => {
    const services = initialData?.services || [];
    const numberOfPeople = initialData?.numberOfPeople || 1;
    
    // Base time per person: 1.5 hours for hair & makeup, 1 hour for makeup only, 0.75 hours for hair only
    let totalMinutes = 0;
    
    services.forEach((service: any) => {
      if (service.needsHairAndMakeup) {
        totalMinutes += 90; // 1.5 hours
      } else if (service.needsMakeupOnly) {
        totalMinutes += 60; // 1 hour
      } else if (service.needsHairOnly) {
        totalMinutes += 45; // 0.75 hours
      }
      
      // Add time for extensions (30 min) and jewelry setting (15 min)
      if (service.needsExtensions) {
        totalMinutes += 30;
      }
      if (service.needsJewelrySetting) {
        totalMinutes += 15;
      }
    });
    
    // If no services, default to 90 minutes per person
    if (totalMinutes === 0) {
      totalMinutes = numberOfPeople * 90;
    }
    
    return totalMinutes;
  }, [initialData?.services, initialData?.numberOfPeople]);

  // Calculate finish time based on start time and duration
  const finishTime = useMemo(() => {
    const [time, period] = startTime.split(' ');
    const [hours, minutes] = time.split(':').map(Number);
    
    let hour24 = hours;
    if (period === 'PM' && hours !== 12) hour24 += 12;
    if (period === 'AM' && hours === 12) hour24 = 0;
    
    const startMinutes = hour24 * 60 + minutes;
    const finishMinutes = startMinutes + serviceDuration;
    
    let finishHour24 = Math.floor(finishMinutes / 60);
    const finishMin = finishMinutes % 60;
    
    if (finishHour24 >= 24) finishHour24 -= 24;
    
    const finishPeriod = finishHour24 >= 12 ? 'PM' : 'AM';
    let finishHour12 = finishHour24 % 12;
    if (finishHour12 === 0) finishHour12 = 12;
    
    return `${finishHour12}:${finishMin.toString().padStart(2, '0')} ${finishPeriod}`;
  }, [startTime, serviceDuration]);

  // Calculate number of artists needed
  const calculatedArtists = useMemo(() => {
    const numberOfPeople = initialData?.numberOfPeople || 1;
    // 1 artist can handle 2 people efficiently
    return Math.ceil(numberOfPeople / 2);
  }, [initialData?.numberOfPeople]);

  // Check if early morning (6 AM or earlier)
  const isEarlyMorning = useMemo(() => {
    const [time, period] = startTime.split(' ');
    const hours = parseInt(time.split(':')[0]);
    return period === 'AM' && hours <= 6;
  }, [startTime]);

  useEffect(() => {
    // Update number of artists when calculated artists changes
    if (calculatedArtists > 0) {
      setNumberOfArtists(calculatedArtists);
    }
  }, [calculatedArtists]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const additionalArtistFee = numberOfArtists > 1 ? (numberOfArtists - 1) * 30 : 0;
    
    onNext({ 
      startTime,
      finishByTime: finishTime,
      appointmentTimeRange: `${startTime} - ${finishTime}`,
      numberOfArtists,
      isEarlyMorning,
      serviceDuration,
      additionalArtistFee
    });
  };

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-4">
          Select Start Time *
        </h1>
        <p className="text-gray-400 mb-8">
          Choose when you'd like the appointment to start. We'll calculate the finish time based on your services.
        </p>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Start Time Selection */}
          <div className="bg-gray-900 p-6 rounded-lg">
            <label className="block text-lg font-medium mb-4">
              Start Time *
            </label>
            <div className="relative">
              <select
                id="start-time-select"
                aria-label="Select Start Time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-white appearance-none custom-scroll"
                required
              >
                {TIME_SLOTS.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          {/* Time Range Display */}
          <div className="bg-gray-900 p-6 rounded-lg">
            <h2 className="text-xl font-semibold mb-4">Appointment Time</h2>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-400">Start Time:</span>
                <span className="text-white font-semibold">{startTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Finish Time:</span>
                <span className="text-white font-semibold">{finishTime}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Duration:</span>
                <span className="text-white font-semibold">
                  {Math.floor(serviceDuration / 60)}h {serviceDuration % 60}m
                </span>
              </div>
            </div>
          </div>

          {/* Early Morning Warning */}
          {isEarlyMorning && (
            <div className="bg-yellow-900/20 border border-yellow-500 rounded-lg p-4">
              <p className="text-yellow-400">
                ⚠️ Early morning appointment (6 AM or earlier). An early fee may apply.
              </p>
            </div>
          )}

          {/* Number of Artists */}
          <div className="bg-gray-900 p-6 rounded-lg">
            <label className="block text-lg font-medium mb-4">
              Number of Artists *
            </label>
            <p className="text-sm text-gray-400 mb-4">
              Recommended: {calculatedArtists} artist{calculatedArtists !== 1 ? 's' : ''} for {initialData?.numberOfPeople || 1} person{initialData?.numberOfPeople !== 1 ? 's' : ''}
            </p>
            <input
              type="number"
              min="1"
              max="10"
              value={numberOfArtists}
              onChange={(e) => setNumberOfArtists(parseInt(e.target.value) || 1)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-white"
              required
            />
            {numberOfArtists > 1 && (
              <p className="text-sm text-gray-400 mt-2">
                Additional artist fee: ${(numberOfArtists - 1) * 30} ($30 per additional artist)
              </p>
            )}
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

export default TimeSelection;