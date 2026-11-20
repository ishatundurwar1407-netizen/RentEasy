import toast from 'react-hot-toast';

/**
 * RentEasy Theme-Aware Toast Notifications
 */
export const showToast = {
  success: (message) =>
    toast.success(message, {
      style: {
        borderRadius: '16px',
        background: '#0F172A',
        color: '#FFFFFF',
        fontSize: '14px',
        fontWeight: '500',
        padding: '12px 18px',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)',
      },
      iconTheme: {
        primary: '#16A34A',
        secondary: '#FFFFFF',
      },
    }),

  error: (message) =>
    toast.error(message, {
      style: {
        borderRadius: '16px',
        background: '#0F172A',
        color: '#FFFFFF',
        fontSize: '14px',
        fontWeight: '500',
        padding: '12px 18px',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)',
      },
      iconTheme: {
        primary: '#DC2626',
        secondary: '#FFFFFF',
      },
    }),

  info: (message) =>
    toast(message, {
      icon: 'ℹ️',
      style: {
        borderRadius: '16px',
        background: '#0F172A',
        color: '#FFFFFF',
        fontSize: '14px',
        fontWeight: '500',
        padding: '12px 18px',
        boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)',
      },
    }),
};

export default showToast;
