import React, { useRef, useState } from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useMotionTemplate,
} from 'motion/react';
import '../spatial-theme.css';

/* ============================================================================
   1. SpatialBackdrop — Volumetric 3D Horizon & Ambient Aurora Stage
   ============================================================================ */
export interface SpatialBackdropProps {
  activeAccent?: 'rose' | 'cyan' | 'violet' | 'emerald';
}

const ACCENT_ORBS: Record<NonNullable<SpatialBackdropProps['activeAccent']>, { primary: string; secondary: string }> = {
  rose: {
    primary: 'rgba(207, 85, 108, 0.22)',
    secondary: 'rgba(255, 129, 119, 0.14)',
  },
  cyan: {
    primary: 'rgba(56, 189, 248, 0.20)',
    secondary: 'rgba(99, 102, 241, 0.15)',
  },
  violet: {
    primary: 'rgba(168, 85, 247, 0.22)',
    secondary: 'rgba(236, 72, 153, 0.14)',
  },
  emerald: {
    primary: 'rgba(16, 185, 129, 0.19)',
    secondary: 'rgba(56, 189, 248, 0.14)',
  },
};

export const SpatialBackdrop: React.FC<SpatialBackdropProps> = ({ activeAccent = 'rose' }) => {
  const colors = ACCENT_ORBS[activeAccent];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#07060b]"
    >
      {/* Ambient Volumetric Light Orbs */}
      <motion.div
        animate={{
          background: `radial-gradient(circle at 24% 18%, ${colors.primary} 0%, transparent 52%)`,
        }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
        className="absolute inset-0"
      />
      <motion.div
        animate={{
          background: `radial-gradient(circle at 80% 78%, ${colors.secondary} 0%, transparent 55%)`,
        }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
        className="absolute inset-0"
      />

      {/* Top Studio Keylight */}
      <div
        className="absolute inset-x-0 top-0 h-[420px]"
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 50% -10%, rgba(255,255,255,0.08), transparent 75%)',
        }}
      />

      {/* 3D Perspective Horizon Floor Grid */}
      <div className="absolute inset-x-0 bottom-[-18%] h-[62%] overflow-hidden opacity-80">
        <div className="spatial-horizon-grid h-full w-full" />
      </div>

      {/* Subtle Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 55%, rgba(4, 3, 8, 0.72) 100%)',
        }}
      />
    </div>
  );
};

/* ============================================================================
   2. TiltCard3D — Cursor-Tracked Spring 3D Card with Specular Glare
   ============================================================================ */
export interface TiltCard3DProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glareOpacity?: number;
  scaleOnHover?: number;
  disabled?: boolean;
  onClick?: () => void;
}

export const TiltCard3D: React.FC<TiltCard3DProps> = ({
  children,
  className = '',
  maxTilt = 8,
  glareOpacity = 0.16,
  scaleOnHover = 1.012,
  disabled = false,
  onClick,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const smoothX = useSpring(mouseX, { stiffness: 260, damping: 24, mass: 0.6 });
  const smoothY = useSpring(mouseY, { stiffness: 260, damping: 24, mass: 0.6 });

  const rotateX = useTransform(smoothY, [0, 1], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [0, 1], [-maxTilt, maxTilt]);

  const glareX = useTransform(smoothX, [0, 1], ['0%', '100%']);
  const glareY = useTransform(smoothY, [0, 1], ['0%', '100%']);
  const glareBackground = useMotionTemplate`radial-gradient(360px circle at ${glareX} ${glareY}, rgba(255, 255, 255, ${glareOpacity}), transparent 72%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    const y = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);
    mouseX.set(x);
    mouseY.set(y);
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  if (disabled) {
    return (
      <div onClick={onClick} className={className}>
        {children}
      </div>
    );
  }

  return (
    <div className="perspective-stage">
      <motion.div
        ref={cardRef}
        onClick={onClick}
        onPointerEnter={() => setIsHovered(true)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        whileHover={{ scale: scaleOnHover }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className={`relative ${className}`}
      >
        {children}
        <motion.div
          aria-hidden="true"
          style={{
            background: glareBackground,
            opacity: isHovered ? 1 : 0,
          }}
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
        />
      </motion.div>
    </div>
  );
};

/* ============================================================================
   3. DepthLayer — Z-Axis Elevation Helper Inside TiltCard3D
   ============================================================================ */
export interface DepthLayerProps {
  children: React.ReactNode;
  depth?: number;
  className?: string;
}

export const DepthLayer: React.FC<DepthLayerProps> = ({
  children,
  depth = 24,
  className = '',
}) => {
  return (
    <div
      style={{ transform: `translateZ(${depth}px)`, transformStyle: 'preserve-3d' }}
      className={className}
    >
      {children}
    </div>
  );
};

/* ============================================================================
   4. SpatialStageTransition — 3D Camera Tab Switcher
   ============================================================================ */
export interface SpatialStageProps {
  stageKey: string;
  children: React.ReactNode;
  className?: string;
}

export const SpatialStageTransition: React.FC<SpatialStageProps> = ({
  stageKey,
  children,
  className = '',
}) => {
  return (
    <div className={`perspective-stage relative ${className}`}>
      <AnimatePresence mode="wait">
        <motion.div
          key={stageKey}
          initial={{ opacity: 0, rotateX: 6, scale: 0.965, y: 18, filter: 'blur(6px)' }}
          animate={{ opacity: 1, rotateX: 0, scale: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, rotateX: -5, scale: 0.975, y: -12, filter: 'blur(4px)' }}
          transition={{
            type: 'spring',
            stiffness: 260,
            damping: 26,
            mass: 0.85,
          }}
          className="preserve-3d h-full w-full"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

/* ============================================================================
   5. SpatialKeepAlivePane — Keeps Canvas Mounted While Animating 3D Entry
   ============================================================================ */
export interface SpatialKeepAlivePaneProps {
  active: boolean;
  children: React.ReactNode;
  className?: string;
}

export const SpatialKeepAlivePane: React.FC<SpatialKeepAlivePaneProps> = ({
  active,
  children,
  className = '',
}) => {
  return (
    <motion.div
      initial={false}
      animate={
        active
          ? {
              opacity: 1,
              scale: 1,
              rotateX: 0,
              y: 0,
              filter: 'blur(0px)',
              pointerEvents: 'auto' as const,
            }
          : {
              opacity: 0,
              scale: 0.97,
              rotateX: -4,
              y: 14,
              filter: 'blur(6px)',
              pointerEvents: 'none' as const,
            }
      }
      transition={{ type: 'spring', stiffness: 270, damping: 27 }}
      aria-hidden={!active}
      className={`${active ? 'relative z-10' : 'fixed inset-0 -z-10 overflow-hidden select-none'} ${className}`}
    >
      {children}
    </motion.div>
  );
};

/* ============================================================================
   6. SpatialPillTabs — Morphing layoutId 3D Segmented Navigation Pills
   ============================================================================ */
export interface SpatialPillOption<T extends string> {
  id: T;
  label: string;
  badge?: string;
  icon?: React.ReactNode;
}

export interface SpatialPillTabsProps<T extends string> {
  layoutGroupId: string;
  options: SpatialPillOption<T>[];
  value: T;
  onChange: (next: T) => void;
  size?: 'sm' | 'md';
  className?: string;
}

export function SpatialPillTabs<T extends string>({
  layoutGroupId,
  options,
  value,
  onChange,
  size = 'md',
  className = '',
}: SpatialPillTabsProps<T>) {
  const paddingCls = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-sm';

  return (
    <div
      role="tablist"
      className={`inline-flex items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.04] p-1 backdrop-blur-xl ${className}`}
    >
      {options.map((option) => {
        const isActive = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.id)}
            className={`relative inline-flex items-center gap-2 rounded-xl font-medium transition-colors duration-200 ${paddingCls} ${
              isActive ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId={layoutGroupId}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-xl border border-white/20 bg-gradient-to-r from-[#cf556c]/80 via-[#e86b79]/75 to-[#ff8177]/80 shadow-[0_6px_22px_rgba(207,85,108,0.45)]"
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              {option.icon}
              <span>{option.label}</span>
              {option.badge && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ${
                    isActive ? 'bg-black/30 text-white' : 'bg-white/10 text-zinc-300'
                  }`}
                >
                  {option.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================================
   7. FloatingGlassDock — Floating 3D HUD Dock Container
   ============================================================================ */
export interface FloatingGlassDockProps {
  children: React.ReactNode;
  className?: string;
}

export const FloatingGlassDock: React.FC<FloatingGlassDockProps> = ({
  children,
  className = '',
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      className={`spatial-glass-heavy inline-flex items-center gap-1.5 rounded-2xl px-2.5 py-1.5 ${className}`}
    >
      {children}
    </motion.div>
  );
};
