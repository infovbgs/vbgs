import React from 'react';

interface ProgressProps {
  value: number; // 0 to 100
  className?: string;
}

export const Progress: React.FC<ProgressProps> = ({ value, className = '' }) => {
  const percentage = Math.min(Math.max(value, 0), 100);

  return (
    <div className={`w-full bg-paper-dim rounded-full h-2.5 overflow-hidden ${className}`}>
      <div
        className="bg-teal h-full rounded-full transition-all duration-500 ease-out"
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
};
