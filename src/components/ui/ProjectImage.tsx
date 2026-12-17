import React, { useState } from 'react';
import { Layers } from 'lucide-react';

interface ProjectImageProps {
  src?: string;
  alt: string;
  category?: string;
  className?: string;
}

export function ProjectImage({ src, alt, category, className = 'w-full h-44 object-cover' }: ProjectImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-[#141414] to-[#1F160D] text-slate-300 px-4 text-center ${className}`}
      >
        <Layers className="w-7 h-7 text-[#F59E0B] mb-2" aria-hidden="true" />
        <span className="text-xs font-medium tracking-wide text-slate-300 truncate max-w-full">
          {category || 'NEXBRIDGE Venture'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
