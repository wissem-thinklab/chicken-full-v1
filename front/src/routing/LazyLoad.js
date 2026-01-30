import React, { Suspense } from 'react';

// Loading component
const LoadingSpinner = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="absolute inset-0 bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 opacity-90"></div>
    <div className="relative z-10">
      <div className="w-16 h-16 border-4 border-game-primary border-t-transparent rounded-full animate-spin"></div>
      <p className="text-white mt-4 text-center">Loading...</p>
    </div>
  </div>
);

// Lazy load component wrapper
export const LazyLoad = ({ children }) => (
  <Suspense fallback={<LoadingSpinner />}>
    {children}
  </Suspense>
);

// Higher-order component for lazy loading
export const withLazyLoad = (Component) => {
  return (props) => (
    <LazyLoad>
      <Component {...props} />
    </LazyLoad>
  );
};
