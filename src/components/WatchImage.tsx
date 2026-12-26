import { useState } from 'react';
import { Watch } from 'lucide-react';

interface WatchImageProps {
  src: string;
  alt: string;
  className?: string;
  fit?: 'cover' | 'contain';
}

export function WatchImage({ src, alt, className = '', fit = 'cover' }: WatchImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#edeae3] dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Watch className="w-6 h-6" strokeWidth={1.3} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${fit === 'cover' ? 'object-cover' : 'object-contain'} ${className}`}
    />
  );
}
