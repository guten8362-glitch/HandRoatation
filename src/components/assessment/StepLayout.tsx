import React from 'react';
import { motion } from 'motion/react';

interface StepLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  isFullWidth?: boolean;
}

export const StepLayout: React.FC<StepLayoutProps> = ({ children, title, subtitle, isFullWidth }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={`flex flex-col h-full w-full mx-auto ${isFullWidth ? 'max-w-none' : 'max-w-5xl'}`}
    >
      {(title || subtitle) && (
        <div className="mb-8 text-center">
          {title && <h2 className="text-3xl font-black text-slate-900 tracking-tight">{title}</h2>}
          {subtitle && <p className="text-slate-500 mt-2 font-medium">{subtitle}</p>}
        </div>
      )}
      <div className="flex-1 flex flex-col min-h-0">
        {children}
      </div>
    </motion.div>
  );
};
