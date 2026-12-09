import { motion, useScroll, useSpring } from 'motion/react';
import type { ReactNode } from 'react';

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: 'up' | 'left' | 'right' | 'none';
}

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

/**
 * Scroll progress hairline pinned cleanly at the top edge using GPU transform scaleX.
 */
export function ScrollProgressRail() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-[2px] origin-left bg-[#C45308]"
      style={{ scaleX }}
    />
  );
}

/**
 * Directional architectural reveal using Motion viewport observers.
 * Respects global <MotionConfig reducedMotion="user">.
 */
export function Reveal({
  children,
  className = '',
  delay = 0,
  direction = 'up',
}: RevealProps) {
  const initialOffset =
    direction === 'up'
      ? { y: 20, x: 0 }
      : direction === 'left'
        ? { x: -22, y: 0 }
        : direction === 'right'
          ? { x: 22, y: 0 }
          : { x: 0, y: 0 };

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, ...initialOffset }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{
        duration: 0.52,
        delay,
        ease: EXPO_OUT,
      }}
    >
      {children}
    </motion.div>
  );
}
