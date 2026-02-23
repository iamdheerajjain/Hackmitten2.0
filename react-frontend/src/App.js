import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Analysis from './pages/Analysis';
import RiskDashboard from './pages/RiskDashboard';
import Recommendations from './pages/Recommendations';
import { AnalysisProvider } from './utils/AnalysisContext';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <AnalysisProvider>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
          
          {/* Main content area */}
          <div className="lg:pl-72">            
            <main className="py-6 lg:py-10">
              <div className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                <Routes>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/analysis" element={<Analysis />} />
                  <Route path="/risk-dashboard" element={<RiskDashboard />} />
                  <Route path="/recommendations" element={<Recommendations />} />
                </Routes>
              </div>
            </main>
          </div>
        </div>
      </Router>
    </AnalysisProvider>
  );
}

export default App;