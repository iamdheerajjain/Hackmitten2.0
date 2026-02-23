import React from 'react';

export default function BrandingCard({ variant = 'default', className = '' }) {
  const variants = {
    default: {
      container: 'bg-gradient-to-br from-indigo-600 via-purple-600 to-indigo-800',
      accent: 'bg-white/20',
      text: 'text-white',
      subtext: 'text-indigo-100'
    },
    light: {
      container: 'bg-gradient-to-br from-gray-50 to-white border border-gray-200',
      accent: 'bg-indigo-100',
      text: 'text-gray-900',
      subtext: 'text-gray-600'
    },
    primary: {
      container: 'shadow-xl',
      containerStyle: { background: 'linear-gradient(135deg, #1A2B42 0%, #2A3B52 50%, #1A2B42 100%)' },
      accent: 'bg-white/25',
      text: 'text-white',
      subtext: 'text-blue-100'
    },
    logo: {
      container: 'shadow-xl border border-blue-200/20',
      containerStyle: { backgroundColor: '#1A2B42' },
      accent: 'bg-white/20',
      text: 'text-white',
      subtext: 'text-blue-100'
    }
  };

  const style = variants[variant] || variants.default;

  return (
    <div 
      className={`${style.container} rounded-2xl p-6 backdrop-blur-sm relative overflow-hidden ${className}`}
      style={style.containerStyle || {}}
    >
      {/* Logo and Brand Section */}
      <div className="flex items-center space-x-4 mb-4">
        <div className="bg-white rounded-xl p-3 shadow-lg">
          <img 
            src="/logo.png" 
            alt="ClauseSense Logo" 
            className="h-10 w-10 object-contain"
          />
        </div>
        <div>
          <h2 className={`text-2xl font-bold tracking-tight ${style.text}`}>
            ClauseSense
          </h2>
          <p className={`text-sm font-medium ${style.subtext}`}>
            Smarter insights for safer contracts
          </p>
        </div>
      </div>

      {/* Feature Highlights */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className={`${style.accent} rounded-lg p-3 text-center backdrop-blur-sm`}>
          <div className={`text-lg font-bold ${style.text}`}>AI</div>
          <div className={`text-xs ${style.subtext}`}>Powered</div>
        </div>
        <div className={`${style.accent} rounded-lg p-3 text-center backdrop-blur-sm`}>
          <div className={`text-lg font-bold ${style.text}`}>Risk</div>
          <div className={`text-xs ${style.subtext}`}>Analysis</div>
        </div>
        <div className={`${style.accent} rounded-lg p-3 text-center backdrop-blur-sm`}>
          <div className={`text-lg font-bold ${style.text}`}>Smart</div>
          <div className={`text-xs ${style.subtext}`}>Insights</div>
        </div>
      </div>

      {/* Brand Accent Elements */}
      <div className="flex items-center justify-between">
        <div className="flex space-x-2">
          <div className={`w-3 h-3 ${style.accent} rounded-full`}></div>
          <div className={`w-3 h-3 ${style.accent} rounded-full opacity-75`}></div>
          <div className={`w-3 h-3 ${style.accent} rounded-full opacity-50`}></div>
        </div>
        <div className={`text-xs font-semibold ${style.subtext} uppercase tracking-wider`}>
          Legal Intelligence Platform
        </div>
      </div>

      {/* Subtle background pattern */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="w-full h-full" style={{
          backgroundImage: `radial-gradient(circle at 25% 25%, white 2px, transparent 2px), radial-gradient(circle at 75% 75%, white 2px, transparent 2px)`,
          backgroundSize: '20px 20px'
        }}></div>
      </div>
    </div>
  );
}