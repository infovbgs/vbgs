
import { API_BASE_URL } from "@/lib/api";
import React from 'react';

async function getStats() {
  try {
    // Fetch live statistics from NestJS backend API with cache validation
    const res = await fetch(`${API_BASE_URL}/stats`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) throw new Error();
    return await res.json();
  } catch {
    // Return blueprint fallback values if backend is unreachable
    return {
      fundsRaised: 12000000,
      childrenHelped: 12000,
      volunteers: 300,
      villages: 120,
      yearsCount: 15,
    };
  }
}

export const Stats = async () => {
  const statsData = await getStats();

  const formatFunds = (amount: number) => {
    if (amount >= 10000000) {
      return `₹${(amount / 10000000).toFixed(1)} Cr`;
    }
    return `₹${amount.toLocaleString('en-IN')}`;
  };

  const stats = [
    { label: 'Raised to date', value: formatFunds(statsData.fundsRaised) },
    { label: 'Children helped', value: `${statsData.childrenHelped.toLocaleString()}+` },
    { label: 'Villages reached', value: statsData.villages.toString() },
    { label: 'On the ground', value: `${statsData.yearsCount} yrs` },
  ];

  return (
    <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] px-6 lg:px-8 -mt-12 relative z-10 w-full">
      <div className="bg-white rounded-2xl relative shadow-diffused grid grid-cols-2 md:grid-cols-4 border border-line">
        {/* Passbook border punches */}
        <div className="absolute left-[-13px] top-1/2 -translate-y-1/2 w-[26px] h-[26px] rounded-full bg-paper border border-line"></div>
        <div className="absolute right-[-13px] top-1/2 -translate-y-1/2 w-[26px] h-[26px] rounded-full bg-paper border border-line"></div>

        {/* Verified Stamp */}
        <div className="absolute top-[-16px] right-[14px] w-[74px] h-[74px] rounded-full border-2 border-[#B33A3A] text-[#B33A3A] flex items-center justify-center text-center font-mono text-[9px] font-bold tracking-wider rotate-[-14deg] bg-white/95 leading-tight uppercase shrink-0 pointer-events-none select-none z-20 shadow-diffused">
          Verified<br />Impact
        </div>

        {stats.map((stat, index) => (
          <div
            key={index}
            className={`p-6 md:p-8 text-center relative border-dashed border-line transition-colors duration-200 hover:bg-[#FBFAF5] ${index % 2 === 0 ? 'border-r' : 'md:border-r border-r-0'
              } ${index === 3 ? 'border-r-0' : ''}`}
          >
            <div className="font-mono text-2xl md:text-3xl font-semibold text-navy leading-none">
              {stat.value}
            </div>
            <div className="text-[11px] uppercase tracking-wider text-ink-soft mt-2.5 font-semibold">
              {stat.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
