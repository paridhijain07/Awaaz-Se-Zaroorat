import React from "react";

export default function BrandLogo({ size = 36, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Awaaz Se Zaroorat logo"
    >
      <defs>
        <linearGradient id="azBg" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1B202A" />
          <stop offset="100%" stopColor="#0C0E12" />
        </linearGradient>
        <linearGradient id="azDiya" x1="32" y1="15" x2="32" y2="51" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F7C78E" />
          <stop offset="55%" stopColor="#E89143" />
          <stop offset="100%" stopColor="#C96424" />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill="url(#azBg)"
        stroke="#F4B678"
        strokeOpacity="0.24"
        strokeWidth="1.5"
      />
      <path
        d="M18 27C18 19.268 24.268 13 32 13C39.732 13 46 19.268 46 27"
        stroke="#F4B678"
        strokeOpacity="0.34"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M13 27C13 16.507 21.507 8 32 8C42.493 8 51 16.507 51 27"
        stroke="#F4B678"
        strokeOpacity="0.14"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M32 17C24.82 17 19 22.72 19 29.78C19 38.94 29.55 48.24 31.34 49.76C31.72 50.08 32.28 50.08 32.66 49.76C34.45 48.24 45 38.94 45 29.78C45 22.72 39.18 17 32 17Z"
        fill="url(#azDiya)"
      />
      <rect x="26.5" y="27" width="2.4" height="6.8" rx="1.2" fill="#0C0E12" />
      <rect x="30.8" y="23.2" width="2.4" height="12.6" rx="1.2" fill="#0C0E12" />
      <rect x="35.1" y="27" width="2.4" height="6.8" rx="1.2" fill="#0C0E12" />
    </svg>
  );
}
