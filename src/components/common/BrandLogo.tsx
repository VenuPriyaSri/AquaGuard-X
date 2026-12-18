import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'dark' }) => {
  const isLightText = variant === 'light';

  return (
    <div className="flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="w-7 h-7 sm:w-8 sm:h-8 shrink-0"
      >
        <rect
          width="32"
          height="32"
          rx="7"
          fill={isLightText ? '#0D9488' : '#102A43'}
        />
        <path
          d="M7 18.5C9.5 15.5 12.2 15.5 14.5 18.5C16.8 21.5 19.5 21.5 25 16"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M8.5 13C11 10.5 13.5 10.5 16 13C18.5 15.5 21 15.5 23.5 13"
          stroke={isLightText ? '#CCFBF1' : '#0D9488'}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`text-base sm:text-lg font-bold tracking-tight ${
          isLightText ? 'text-white' : 'text-[#102A43]'
        }`}
      >
        AQUAGUARD <span className="text-[#0D9488]">X</span>
      </span>
    </div>
  );
};
