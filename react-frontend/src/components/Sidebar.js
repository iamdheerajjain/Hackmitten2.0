import React, { Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { Link, useLocation } from 'react-router-dom';
import {
  XMarkIcon,
  HomeIcon,
  DocumentTextIcon,
  ChartBarIcon,
  LightBulbIcon,
  Cog6ToothIcon
} from '@heroicons/react/24/outline';
import { useAnalysis } from '../utils/AnalysisContext';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
  { name: 'Contract Analysis', href: '/analysis', icon: DocumentTextIcon },
  { name: 'Risk Intelligence', href: '/risk-dashboard', icon: ChartBarIcon },
  { name: 'Recommendations', href: '/recommendations', icon: LightBulbIcon },
];

function classNames(...classes) {
  return classes.filter(Boolean).join(' ');
}

export default function Sidebar({ sidebarOpen, setSidebarOpen }) {
  const location = useLocation();
  const { settings, updateSettings } = useAnalysis();

  return (
    <>
      <Transition.Root show={sidebarOpen} as={Fragment}>
        <Dialog as="div" className="relative z-50 lg:hidden" onClose={setSidebarOpen}>
          <Transition.Child
            as={Fragment}
            enter="transition-opacity ease-linear duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="transition-opacity ease-linear duration-300"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-gray-900/80" />
          </Transition.Child>

          <div className="fixed inset-0 flex">
            <Transition.Child
              as={Fragment}
              enter="transition ease-in-out duration-300 transform"
              enterFrom="-translate-x-full"
              enterTo="translate-x-0"
              leave="transition ease-in-out duration-300 transform"
              leaveFrom="translate-x-0"
              leaveTo="-translate-x-full"
            >
              <Dialog.Panel className="relative mr-16 flex w-full max-w-xs flex-1">
                <Transition.Child
                  as={Fragment}
                  enter="ease-in-out duration-300"
                  enterFrom="opacity-0"
                  enterTo="opacity-100"
                  leave="ease-in-out duration-300"
                  leaveFrom="opacity-100"
                  leaveTo="opacity-0"
                >
                  <div className="absolute left-full top-0 flex w-16 justify-center pt-5">
                    <button type="button" className="-m-2.5 p-2.5" onClick={() => setSidebarOpen(false)}>
                      <span className="sr-only">Close sidebar</span>
                      <XMarkIcon className="h-6 w-6 text-white" aria-hidden="true" />
                    </button>
                  </div>
                </Transition.Child>
                <SidebarContent location={location} settings={settings} updateSettings={updateSettings} />
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </Dialog>
      </Transition.Root>

      {/* Static sidebar for desktop */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-50 lg:flex lg:w-72 lg:flex-col">
        <SidebarContent location={location} settings={settings} updateSettings={updateSettings} />
      </div>
    </>
  );
}

function SidebarContent({ location, settings, updateSettings }) {
  return (
    <div className="flex grow flex-col gap-y-5 overflow-y-auto bg-gradient-to-b from-indigo-600 to-purple-600 px-6 pb-4 relative">
      {/* Animated Bubbles Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="bubble bubble-1"></div>
        <div className="bubble bubble-2"></div>
        <div className="bubble bubble-3"></div>
        <div className="bubble bubble-4"></div>
        <div className="bubble bubble-5"></div>
        <div className="bubble bubble-6"></div>
        <div className="bubble bubble-7"></div>
        <div className="bubble bubble-8"></div>
      </div>

      {/* Clean Logo Header */}
      <div className="flex h-20 shrink-0 items-start pt-4 relative z-10">
        <div className="text-white">
          {/* Unified Logo Container */}
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 mb-2 border border-white/20" style={{ boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.1)' }}>
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#1A2B42' }}>
                <img 
                  src="/logo.png" 
                  alt="ClauseSense Logo" 
                  className="h-5 w-5 object-contain"
                />
              </div>
              <h1 className="text-xl font-bold text-white">ClauseSense</h1>
            </div>
          </div>
          <p className="text-indigo-100 text-sm">Smarter insights for safer contracts</p>
        </div>
      </div>
      
      {/* Added spacing */}
      <div className="mt-4"></div>
      
      <nav className="flex flex-1 flex-col relative z-10">
        <ul role="list" className="flex flex-1 flex-col gap-y-7">
          <li>
            <ul role="list" className="-mx-2 space-y-1">
              {navigation.map((item) => (
                <li key={item.name}>
                  <Link
                    to={item.href}
                    className={classNames(
                      location.pathname === item.href
                        ? 'bg-indigo-700 text-white shadow-md'
                        : 'text-indigo-100 hover:text-white hover:bg-indigo-700/50',
                      'group flex gap-x-3 rounded-md p-3 text-sm leading-6 font-semibold transition-all duration-200'
                    )}
                  >
                    <item.icon
                      className={classNames(
                        location.pathname === item.href ? 'text-white' : 'text-indigo-200 group-hover:text-white',
                        'h-6 w-6 shrink-0 transition-colors duration-200'
                      )}
                      aria-hidden="true"
                    />
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
          
          {/* Settings Section */}
          <li className="mt-auto relative z-10">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20 shadow-lg">
              <div className="flex items-center mb-4">
                <svg className="w-5 h-5 mr-2 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <h3 className="text-white text-sm font-semibold">Analysis Settings</h3>
              </div>
              
              <div className="space-y-5">
                {/* Risk Threshold Slider */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <label className="text-white/90 text-sm font-medium">Risk Threshold</label>
                    <span className="bg-white/20 text-white text-xs font-bold px-2 py-1 rounded-full">
                      {settings.riskThreshold}%
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={settings.riskThreshold}
                      onChange={(e) => updateSettings({ riskThreshold: parseInt(e.target.value) })}
                      className="w-full h-2 bg-white/20 rounded-full appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-white/50 transition-all duration-200 custom-slider"
                      style={{
                        background: `linear-gradient(to right, #10b981 0%, #f59e0b ${settings.riskThreshold/2}%, #ef4444 ${settings.riskThreshold}%, #ffffff40 ${settings.riskThreshold}%, #ffffff40 100%)`
                      }}
                    />
                    <div className="flex justify-between text-xs text-white/60 mt-2">
                      <span>Low Risk</span>
                      <span>High Risk</span>
                    </div>
                  </div>
                </div>
                
                {/* Feature Toggles */}
                <div>
                  <div className="text-white/70 text-xs font-medium uppercase tracking-wider mb-3">
                    Feature Controls
                  </div>
                  
                  <div className="space-y-3">
                    {/* Entity Recognition */}
                    <label className="flex items-center group cursor-pointer p-2 rounded-lg hover:bg-white/5 transition-colors duration-200">
                      <div className="relative flex-shrink-0">
                        <input
                          type="checkbox"
                          checked={settings.showEntities}
                          onChange={(e) => updateSettings({ showEntities: e.target.checked })}
                          className="sr-only"
                        />
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all duration-200 ${
                          settings.showEntities 
                            ? 'bg-emerald-500 border-emerald-500 shadow-md' 
                            : 'border-white/40 bg-transparent hover:border-white/60'
                        }`}>
                          {settings.showEntities && (
                            <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </div>
                      </div>
                      <span className="text-white/90 text-sm ml-3 group-hover:text-white transition-colors duration-200">
                        Entity Recognition
                      </span>
                    </label>
                    
                    {/* Section Classification */}
                    <label className="flex items-center group cursor-pointer p-2 rounded-lg hover:bg-white/5 transition-colors duration-200">
                      <div className="relative flex-shrink-0">
                        <input
                          type="checkbox"
                          checked={settings.showSections}
                          onChange={(e) => updateSettings({ showSections: e.target.checked })}
                          className="sr-only"
                        />
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all duration-200 ${
                          settings.showSections 
                            ? 'bg-emerald-500 border-emerald-500 shadow-md' 
                            : 'border-white/40 bg-transparent hover:border-white/60'
                        }`}>
                          {settings.showSections && (
                            <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </div>
                      </div>
                      <span className="text-white/90 text-sm ml-3 group-hover:text-white transition-colors duration-200">
                        Section Classification
                      </span>
                    </label>
                    
                    {/* Alternative Clauses */}
                    <label className="flex items-center group cursor-pointer p-2 rounded-lg hover:bg-white/5 transition-colors duration-200">
                      <div className="relative flex-shrink-0">
                        <input
                          type="checkbox"
                          checked={settings.showSuggestions}
                          onChange={(e) => updateSettings({ showSuggestions: e.target.checked })}
                          className="sr-only"
                        />
                        <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all duration-200 ${
                          settings.showSuggestions 
                            ? 'bg-emerald-500 border-emerald-500 shadow-md' 
                            : 'border-white/40 bg-transparent hover:border-white/60'
                        }`}>
                          {settings.showSuggestions && (
                            <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </div>
                      </div>
                      <span className="text-white/90 text-sm ml-3 group-hover:text-white transition-colors duration-200">
                        Alternative Clauses
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </li>
        </ul>
      </nav>
    </div>
  );
}