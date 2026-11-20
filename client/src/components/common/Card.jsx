import React from 'react';

/**
 * Reusable Surface Card Component with dark mode and hover micro-interactions.
 */
export const Card = ({
  children,
  elevation = 'sm',
  hoverable = false,
  bordered = true,
  className = '',
  onClick,
  ...props
}) => {
  const elevations = {
    none: '',
    sm: 'shadow-xs',
    md: 'shadow-soft',
    lg: 'shadow-soft-lg',
  };

  const hoverStyle = hoverable 
    ? 'hover:-translate-y-1 hover:shadow-soft-lg transition-all duration-300 cursor-pointer' 
    : 'transition-colors';

  const borderStyle = bordered 
    ? 'border border-slate-200 dark:border-slate-800' 
    : '';

  return (
    <div
      onClick={onClick}
      className={`bg-white dark:bg-slate-900 rounded-2xl ${borderStyle} ${elevations[elevation]} ${hoverStyle} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className = '', ...props }) => (
  <div className={`p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 ${className}`} {...props}>
    {children}
  </div>
);

export const CardBody = ({ children, className = '', ...props }) => (
  <div className={`p-5 sm:p-6 ${className}`} {...props}>
    {children}
  </div>
);

export const CardFooter = ({ children, className = '', ...props }) => (
  <div className={`p-4 sm:p-6 pt-0 border-t border-slate-100 dark:border-slate-800 ${className}`} {...props}>
    {children}
  </div>
);

export default Card;
