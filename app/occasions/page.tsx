import React, { Suspense } from 'react';
import OccasionsClient from '@/components/occasions-client';

export default function OccasionsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAF8F5]" />}>
      <OccasionsClient />
    </Suspense>
  );
}
