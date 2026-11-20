/**
 * Reusable Common UI Components
 */
export const Button = ({ children, className = '', ...props }) => (
  <button
    className={`px-4 py-2 rounded-xl font-medium transition-colors ${className}`}
    {...props}
  >
    {children}
  </button>
);
