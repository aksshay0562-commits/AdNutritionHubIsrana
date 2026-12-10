import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  reviewCount?: number;
  size?: 'sm' | 'md';
}

export function StarRating({
  rating,
  reviewCount,
  size = 'sm',
}: StarRatingProps) {
  const starClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const rounded = Math.round(rating * 2) / 2;

  return (
    <div className="inline-flex items-center gap-1.5 tabular-nums">
      <span
        className={`${size === 'sm' ? 'text-xs' : 'text-sm'} font-semibold text-[#0E0E10]`}
      >
        {rating.toFixed(1)}
      </span>
      <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((idx) => {
          const filled = idx <= Math.floor(rounded) || (idx - 0.5 <= rounded);
          return (
            <Star
              key={idx}
              className={`${starClass} ${
                filled
                  ? 'fill-[#E08E00] text-[#E08E00]'
                  : 'fill-stone-200 text-stone-200'
              }`}
              strokeWidth={1.5}
            />
          );
        })}
      </div>
      {reviewCount !== undefined && (
        <span className={`${size === 'sm' ? 'text-xs' : 'text-sm'} text-stone-500`}>
          ({reviewCount >= 1000 ? `${(reviewCount / 1000).toFixed(1)}K` : reviewCount})
        </span>
      )}
    </div>
  );
}
