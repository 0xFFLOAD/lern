import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { cn } from '../lib/utils';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}

export const TiltCard: React.FC<TiltCardProps> = ({ children, className, disabled = false }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotateX = useTransform(y, [-100, 100], ["10deg", "-10deg"]);
  const rotateY = useTransform(x, [-100, 100], ["-10deg", "10deg"]);

  const springConfig = { stiffness: 100, damping: 10, mass: 0.75 };
  const springRotateX = useSpring(rotateX, springConfig);
  const springRotateY = useSpring(rotateY, springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || !ref.current) return;

    const rect = ref.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const centerOffsetX = mouseX - width / 2;
    const centerOffsetY = mouseY - height / 2;

    x.set(centerOffsetX);
    y.set(centerOffsetY);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => !disabled && setIsHovered(true)}
      onMouseLeave={handleMouseLeave}
      style={{
        transformStyle: "preserve-3d",
        rotateX: disabled ? 0 : springRotateX,
        rotateY: disabled ? 0 : springRotateY,
        scale: !disabled && isHovered ? 1.02 : 1,
      }}
      transition={{ type: "spring", stiffness: 100, damping: 10, mass: 0.75 }}
      className={cn(
        "relative transition-all duration-300 ease-out",
        className
      )}
    >
      <div
        style={{
          transform: disabled ? "none" : "translateZ(20px)", // Lift content slightly
        }}
      >
        {children}
      </div>
    </motion.div>
  );
};
