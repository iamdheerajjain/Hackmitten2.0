import React from 'react';
import { useAnalysis } from '../utils/AnalysisContext';
import { Link } from 'react-router-dom';
import {
  DocumentTextIcon,
  ChartBarIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';

const stats = [
  { name: 'Total Contracts Analyzed', value: '12', icon: DocumentTextIcon, color: 'text-blue-600' },
  { name: 'High Risk Contracts', value: '3', icon: ExclamationTriangleIcon, color: 'text-red-600' },
  { name: 'Risk-Free Contracts', value: '7', icon: CheckCircleIcon, color: 'text-green-600' },
  { name: 'Average Risk Score', value: '42%', icon: ChartBarIcon, color: 'text-orange-600' },
];

export default function Dashboard() {
  const { analysisResult, filename } = useAnalysis();

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 gradient-text">
          Legal Risk Intelligence Platform
        </h1>
        <p className="mt-2 text-lg text-gray-600">
          Enterprise-grade contract analysis powered by artificial intelligence
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {stats.map((stat) => (
          <div key={stat.name} className="card card-hover">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <stat.icon className={`h-8 w-8 ${stat.color}`} aria-hidden="true" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">{stat.name}</dt>
                  <dd className="text-2xl font-semibold text-gray-900">{stat.value}</dd>
                </dl>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Upload Section */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Start</h2>
          <p className="text-gray-600 mb-6">
            Upload a contract document to begin AI-powered risk analysis
          </p>
          <Link
            to="/analysis"
            className="btn-primary inline-flex items-center"
          >
            <DocumentTextIcon className="h-5 w-5 mr-2" />
            Start Contract Analysis
          </Link>
        </div>

        {/* Recent Analysis */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Analysis</h2>
          {analysisResult && filename ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <h3 className="font-medium text-gray-900">{filename}</h3>
                  <p className="text-sm text-gray-500">
                    Risk Score: {analysisResult.risk_score}%
                  </p>
                </div>
                <span className={`risk-badge-${analysisResult.risk_level.toLowerCase()}`}>
                  {analysisResult.risk_level} Risk
                </span>
              </div>
              <Link
                to="/risk-dashboard"
                className="btn-secondary inline-flex items-center"
              >
                <ChartBarIcon className="h-5 w-5 mr-2" />
                View Full Analysis
              </Link>
            </div>
          ) : (
            <div className="text-center py-8">
              <DocumentTextIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No contracts analyzed yet</p>
              <p className="text-sm text-gray-400 mt-1">
                Upload your first contract to get started
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Feature Overview */}
      <div className="mt-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Platform Capabilities</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card card-hover">
            <div className="text-center">
              <ExclamationTriangleIcon className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Risk Assessment</h3>
              <p className="text-gray-600">
                Advanced AI models identify and score risky clauses with high precision
              </p>
            </div>
          </div>
          
          <div className="card card-hover">
            <div className="text-center">
              <ChartBarIcon className="h-12 w-12 text-blue-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Analytics Dashboard</h3>
              <p className="text-gray-600">
                Comprehensive visualizations and insights for strategic decision making
              </p>
            </div>
          </div>
          
          <div className="card card-hover">
            <div className="text-center">
              <CheckCircleIcon className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Smart Recommendations</h3>
              <p className="text-gray-600">
                AI-powered alternative clauses and strategic negotiation guidance
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}