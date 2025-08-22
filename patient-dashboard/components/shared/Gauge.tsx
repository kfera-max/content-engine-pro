
import React from 'react';

interface GaugeProps {
  value: number;
  label: string;
}

const Gauge: React.FC<GaugeProps> = ({ value, label }) => {
  const circumference = 2 * Math.PI * 40; // 2 * pi * radius
  const offset = circumference - (value / 100) * circumference;

  const getStrokeColor = (val: number) => {
    if (val > 80) return 'stroke-teal-400';
    if (val > 60) return 'stroke-yellow-400';
    return 'stroke-red-500';
  };

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative w-32 h-32">
        <svg className="w-full h-full" viewBox="0 0 100 100">
          <circle
            className="text-gray-700"
            strokeWidth="8"
            stroke="currentColor"
            fill="transparent"
            r="40"
            cx="50"
            cy="50"
          />
          <circle
            className={`transform -rotate-90 origin-center transition-all duration-500 ${getStrokeColor(value)}`}
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            stroke="currentColor"
            fill="transparent"
            r="40"
            cx="50"
            cy="50"
          />
        </svg>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-2xl font-bold text-white">
          {value}
        </div>
      </div>
      <p className="mt-2 text-sm font-medium text-gray-400">{label}</p>
    </div>
  );
};

export default Gauge;
