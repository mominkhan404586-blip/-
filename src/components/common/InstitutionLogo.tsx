import type { LogoShape, LogoTransform } from '../../types';

interface InstitutionLogoProps {
  src?: string;
  alt: string;
  shape?: LogoShape;
  transform?: LogoTransform;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  fallbackSrc?: string;
  className?: string;
}

const SHAPE_CLASSES: Record<LogoShape, string> = {
  circle: 'rounded-full',
  square: 'rounded-none',
  rounded: 'rounded-2xl',
  rectangle: 'rounded-xl',
  original: 'rounded-xl',
};

const SIZE_CLASSES: Record<NonNullable<InstitutionLogoProps['size']>, Record<LogoShape, string>> = {
  xs: {
    circle: 'w-8 h-8',
    square: 'w-8 h-8',
    rounded: 'w-8 h-8',
    rectangle: 'w-11 h-8',
    original: 'w-8 h-8',
  },
  sm: {
    circle: 'w-9 h-9',
    square: 'w-9 h-9',
    rounded: 'w-9 h-9',
    rectangle: 'w-12 h-9',
    original: 'w-9 h-9',
  },
  md: {
    circle: 'w-11 h-11',
    square: 'w-11 h-11',
    rounded: 'w-11 h-11',
    rectangle: 'w-16 h-10',
    original: 'w-11 h-11',
  },
  lg: {
    circle: 'w-14 h-14',
    square: 'w-14 h-14',
    rounded: 'w-14 h-14',
    rectangle: 'w-20 h-12',
    original: 'w-14 h-14',
  },
  xl: {
    circle: 'w-24 h-24',
    square: 'w-24 h-24',
    rounded: 'w-24 h-24',
    rectangle: 'w-36 h-20',
    original: 'w-28 h-24',
  },
};

/**
 * Non-destructive logo mask renderer.
 * Always keeps the original uploaded image intact and applies only visual shape
 * masks and CSS translate/scale offsets so switching formats later never crops away pixels.
 */
export function InstitutionLogo({
  src,
  alt,
  shape = 'rounded',
  transform,
  size = 'md',
  fallbackSrc = './batchfee-logo.png',
  className = '',
}: InstitutionLogoProps) {
  const effectiveSrc = src || fallbackSrc;
  const isCustom = Boolean(src);
  const safeScale = transform ? Math.max(1, Math.min(2.5, transform.scale || 1)) : 1;
  const safeX = transform ? Math.max(-50, Math.min(50, transform.x || 0)) : 0;
  const safeY = transform ? Math.max(-50, Math.min(50, transform.y || 0)) : 0;

  const isOriginal = shape === 'original' || !isCustom;
  const fitClass = isOriginal ? 'object-contain' : 'object-cover';

  return (
    <div
      className={`relative overflow-hidden shrink-0 flex items-center justify-center ${
        isCustom && shape !== 'original' ? 'bg-white border border-[#DCE6E1]' : 'bg-transparent'
      } ${SHAPE_CLASSES[shape]} ${SIZE_CLASSES[size][shape]} ${className}`}
    >
      <img
        src={effectiveSrc}
        alt={alt}
        draggable={false}
        style={
          isCustom
            ? {
                transform: `translate(${safeX}%, ${safeY}%) scale(${safeScale})`,
                transformOrigin: 'center center',
              }
            : undefined
        }
        className={`w-full h-full ${fitClass} select-none`}
      />
    </div>
  );
}
