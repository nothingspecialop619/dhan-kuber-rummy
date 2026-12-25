import React from 'react';

export function KuberEmblem({ size = 44, className = '', animate = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${animate ? 'animate-float' : ''} ${className}`}
      aria-label="Dhan Kuber Rummy Royal Emblem"
    >
      <defs>
        <radialGradient id="kuberBg" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#3B1A54" />
          <stop offset="55%" stopColor="#120E19" />
          <stop offset="100%" stopColor="#070709" />
        </radialGradient>
        <linearGradient id="kuberGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F9E9B0" />
          <stop offset="48%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#8C6812" />
        </linearGradient>
        <linearGradient id="kuberEmerald" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1BB583" />
          <stop offset="100%" stopColor="#063526" />
        </linearGradient>
      </defs>
      <circle cx="64" cy="64" r="59" fill="url(#kuberBg)" stroke="url(#kuberGold)" strokeWidth="3" />
      <circle cx="64" cy="64" r="52" stroke="url(#kuberGold)" strokeWidth="0.9" strokeDasharray="3 3" opacity="0.7" />
      {/* Royal Lotus Throne */}
      <path
        d="M28 87 C36 76, 48 80, 64 93 C80 80, 92 76, 100 87 C89 99, 76 103, 64 103 C52 103, 39 99, 28 87 Z"
        fill="url(#kuberGold)"
        opacity="0.94"
      />
      <path
        d="M42 84 C49 72, 57 73, 64 85 C71 73, 79 72, 86 84 C79 91, 71 94, 64 94 C57 94, 49 91, 42 84 Z"
        fill="url(#kuberEmerald)"
      />
      {/* Kuber Crown */}
      <path
        d="M64 20 L76 39 L95 31 L88 57 L64 50 L40 57 L33 31 L52 39 Z"
        fill="url(#kuberGold)"
        stroke="#F9E9B0"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Emerald Diamond Gem */}
      <path
        d="M64 47 L81 64 L64 81 L47 64 Z"
        fill="url(#kuberEmerald)"
        stroke="url(#kuberGold)"
        strokeWidth="3"
      />
      <path d="M64 55 L72 64 L64 73 L56 64 Z" fill="url(#kuberGold)" />
      {/* Jewels */}
      <circle cx="64" cy="19" r="3.5" fill="#F9E9B0" />
      <circle cx="33" cy="30" r="2.6" fill="#F9E9B0" />
      <circle cx="95" cy="30" r="2.6" fill="#F9E9B0" />
    </svg>
  );
}
