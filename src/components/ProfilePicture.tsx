// src/components/ProfilePicture.tsx

import React, { useState, useEffect } from 'react';

interface ProfilePictureProps {
  name: string;
  imageUrl?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  onClick?: () => void;
  alt?: string;
  bordered?: boolean;
}

const SIZE_MAP = {
  sm: { container: 'w-8 h-8', text: 'text-xs', svgSize: 32 },
  md: { container: 'w-10 h-10', text: 'text-sm', svgSize: 40 },
  lg: { container: 'w-14 h-14', text: 'text-base', svgSize: 56 },
  xl: { container: 'w-20 h-20', text: 'text-2xl', svgSize: 80 },
};

const ProfilePicture: React.FC<ProfilePictureProps> = ({
  name,
  imageUrl,
  size = 'md',
  className = '',
  onClick,
  alt,
  bordered = true,
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  // ✅ FIX: Reset kapag nagbago ang imageUrl (e.g. bagong upload)
  useEffect(() => {
    setIsLoaded(false);
    setHasError(false);
  }, [imageUrl]);

  const getInitials = (fullName: string) => {
    if (!fullName || fullName.trim() === '') return '?';
    const parts = fullName.trim().split(' ');
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  };

  const initials = getInitials(name);
  const sizeStyles = SIZE_MAP[size];
  const altText = alt || `${name}'s profile picture`;

  const purpleGradients = [
    'from-purple-500 to-purple-600',
    'from-purple-600 to-purple-700',
    'from-indigo-500 to-purple-600',
    'from-purple-400 to-purple-600',
    'from-violet-500 to-purple-600',
  ];
  const colorIndex = name ? name.length % purpleGradients.length : 0;
  const gradientClass = purpleGradients[colorIndex];

  const ringClasses = bordered ? 'ring-2 ring-white shadow-lg' : '';
  const baseClasses = `rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden relative ${sizeStyles.container} ${className}`;

  // ✅ FIX: Kapag may imageUrl at hindi pa nag-e-error, i-render ang img.
  // Nilalagyan natin ng opacity 0 habang loading para hindi mag-flicker, tapos 100 kapag loaded.
  if (imageUrl && !hasError) {
    return (
      <div
        className={`${baseClasses} ${ringClasses} bg-gray-200 dark:bg-gray-700`}
        style={{ aspectRatio: '1/1', width: '100%', height: '100%' }}
        onClick={onClick}
      >
        <img
          key={imageUrl} // ✅ Pinipilit mag-render muli kapag nagbago ang URL
          src={imageUrl}
          alt={altText}
          className="w-full h-full object-cover transition-opacity duration-200"
          style={{
            aspectRatio: '1/1',
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            // ✅ Sikreto: Hindi muna nakikita ang image hangga't hindi pa naka-load
            // Pero may solid background (gray) muna para walang "flicker" sa layout.
            opacity: isLoaded ? 1 : 0,
          }}
          onLoad={() => setIsLoaded(true)}
          onError={() => setHasError(true)}
        />
        
        {/* ✅ Optional: Loading Spinner habang hindi pa naka-load */}
        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-500">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        )}
      </div>
    );
  }

  // Default: Initials
  const svgSize = sizeStyles.svgSize;
  const fontSize = size === 'xl' ? 28 : size === 'lg' ? 20 : size === 'md' ? 14 : 10;

  return (
    <div
      className={`flex-shrink-0 ${sizeStyles.container} ${className}`}
      style={{ aspectRatio: '1/1', width: '100%', height: '100%' }}
      onClick={onClick}
      title={name}
      role="img"
      aria-label={altText}
    >
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${svgSize} ${svgSize}`}
        className={`rounded-full ${ringClasses}`}
        style={{ display: 'block' }}
      >
        <defs>
          <linearGradient id={`grad-${name}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
        </defs>
        <circle cx={svgSize / 2} cy={svgSize / 2} r={svgSize / 2} fill={`url(#grad-${name})`} />
        {bordered && (
          <circle cx={svgSize / 2} cy={svgSize / 2} r={svgSize / 2 - 2} fill="none" stroke="white" strokeWidth={svgSize / 20} opacity="0.6" />
        )}
        <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fill="white" fontSize={fontSize} fontWeight="600" fontFamily="system-ui, -apple-system, sans-serif" letterSpacing="0.5">
          {initials}
        </text>
      </svg>
    </div>
  );
};

export default ProfilePicture;