import React from 'react';
import { motion, useScroll } from 'motion/react';
import { cn } from '../../lib/utils';

export function ScrollProgress({ className, ...props }) {
  const { scrollYProgress } = useScroll();
  return (
    <motion.div
      className={cn(
        'fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-linear-to-r from-[#6366f1] via-[#ec4899] to-[#38bdf8]',
        className
      )}
      style={{ scaleX: scrollYProgress }}
      {...props}
    />
  );
}
