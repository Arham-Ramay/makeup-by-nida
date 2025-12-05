'use client';

import { useEffect, useState } from 'react';
import { fetchRegionsWithAllFields } from '@/lib/airtable';

export default function TestPage() {
  const [regions, setRegions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<any>({});

  useEffect(() => {
    async function loadData() {
      try {
        console.log('Starting to fetch regions...');
        
        const apiKey = process.env.NEXT_PUBLIC_AIRTABLE_API_KEY;
        const baseId = process.env.NEXT_PUBLIC_AIRTABLE_BASE_ID;
        
        setDebugInfo({
          hasApiKey: !!apiKey,
          apiKeyLength: apiKey?.length || 0,
          hasBaseId: !!baseId,
          baseIdLength: baseId?.length || 0,
          timestamp: new Date().toISOString()
        });

        const data = await fetchRegionsWithAllFields();
        setRegions(data);
        setError(null);

      } catch (error: any) {
        setError(error.message || 'Unknown error');
      } finally {
        setLoading(false);
      }
    }
    
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4 text-gray-900">Airtable Test - Loading...</h1>
        <div className="animate-pulse">
          <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
          <div className="h-4 bg-gray-300 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 text-gray-900">
      <h1 className="text-2xl font-bold mb-6">Airtable Test Page</h1>
      
      {/* Debug Info */}
      
      
      {/* Error Display */}
      {error && (
        <div className="mb-6 p-4 bg-red-100 border border-red-300 rounded-lg">
          <h2 className="text-lg font-semibold text-red-900 mb-2">Error</h2>
          <p className="text-red-900">{error}</p>
        </div>
      )}
      
      {/* Summary */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Regions Data</h2>
          <span className="px-3 py-1 bg-gray-900 text-white rounded-full text-sm font-medium">
            {regions.length} region{regions.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>
      
      {/* Regions Display */}
      {regions.length === 0 ? (
        <div className="p-6 bg-yellow-100 border border-yellow-300 rounded-lg">
          <p className="text-yellow-900">No regions found. This could mean:</p>
          <ul className="list-disc pl-5 mt-2 text-yellow-900">
            <li>The Airtable table "Regions" is empty</li>
            <li>The table name is incorrect</li>
            <li>API permission issues</li>
            <li>Field names don't match</li>
          </ul>
          <p className="mt-3 text-sm text-yellow-900">
            Check the browser console for more detailed logs.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {regions.map((region, index) => (
            <div 
              key={region.id || index} 
              className="border border-gray-300 rounded-lg p-6 bg-white shadow-sm text-gray-900"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {region.name || 'Unnamed Region'}
                  </h3>
                  <p className="text-sm text-gray-800">ID: {region.id}</p>
                </div>
                <div className="px-3 py-1 bg-blue-200 text-blue-900 rounded-full text-sm font-medium">
                  {region.cities?.length || 0} cities
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                
                {/* Basic Info */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-1">Basic Info</h4>
                  <div className="space-y-1 text-sm">
                    <div>
                      <span className="text-gray-900 font-medium">Province:</span>{' '}
                      {region.province || 'N/A'}
                    </div>
                    <div>
                      <span className="text-gray-900 font-medium">Tax Rate:</span>{' '}
                      {region.taxRate ? (region.taxRate * 100).toFixed(2) + '%' : 'N/A'}
                    </div>
                    <div>
                      <span className="text-gray-900 font-medium">Tax Name:</span>{' '}
                      {region.taxName || 'N/A'}
                    </div>
                  </div>
                </div>

                {/* Pricing */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-1">Pricing</h4>
                  <div className="space-y-1 text-sm">
                    <div><span className="text-gray-900 font-medium">Travel Fee:</span> ${region.travelFee || 0}</div>
                    <div><span className="text-gray-900 font-medium">Hair Extensions:</span> ${region.pricingRollup?.hairExtensions || 0}</div>
                    <div><span className="text-gray-900 font-medium">Jewelry Setting:</span> ${region.pricingRollup?.jewelrySetting || 0}</div>
                    <div><span className="text-gray-900 font-medium">Early Fee:</span> ${region.pricingRollup?.earlyFee || 0}</div>
                  </div>
                </div>

              </div>
              
              {/* Cities */}
              <div>
                <h4 className="font-medium text-gray-900 mb-1">Cities in this Region</h4>
                {region.cities?.length > 0 ? (
                  <div className="flex flex-wrap gap-2 text-gray-900">
                    {region.cities.map((city: string, i: number) => (
                      <span key={i} className="px-3 py-1 bg-gray-200 text-gray-900 rounded-full text-sm">
                        {city}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-800">No cities found for this region</p>
                )}
              </div>
              
              {/* Raw Data */}
              <details className="mt-4 text-gray-900">
                <summary className="text-sm cursor-pointer hover:text-gray-600">View raw data</summary>
                <pre className="mt-2 p-3 bg-gray-100 border border-gray-300 rounded text-xs overflow-x-auto text-gray-900">
                  {JSON.stringify(region, null, 2)}
                </pre>
              </details>

            </div>
          ))}
        </div>
      )}
      
      {/* Raw JSON */}
      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-3 text-gray-900">Raw JSON Response</h2>
        <div className="bg-gray-100 border border-gray-300 rounded-lg p-4">
          <pre className="text-xs overflow-x-auto text-gray-900">
            {JSON.stringify(regions, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}
