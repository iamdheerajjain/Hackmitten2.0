import React, { useState } from 'react';
import { useAnalysis } from '../utils/AnalysisContext';
import { Link } from 'react-router-dom';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';
import {
  ExclamationTriangleIcon,
  DocumentTextIcon,
  UserGroupIcon,
  CurrencyDollarIcon,
  BuildingOfficeIcon,
  CalendarIcon,
  LightBulbIcon
} from '@heroicons/react/24/outline';

const COLORS = {
  HIGH: '#ef4444',
  MEDIUM: '#f59e0b',
  LOW: '#10b981'
};

export default function RiskDashboard() {
  const { analysisResult, filename } = useAnalysis();
  const [showAllPersons, setShowAllPersons] = useState(false);
  const [showAllOrgs, setShowAllOrgs] = useState(false);
  const [showAllMoney, setShowAllMoney] = useState(false);

  if (!analysisResult) {
    return (
      <div className="animate-fade-in">
        <div className="text-center py-12">
          <DocumentTextIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">No Analysis Data</h2>
          <p className="text-gray-600 mb-6">Upload and analyze a contract to view the risk dashboard</p>
          <Link to="/analysis" className="btn-primary">
            Start Analysis
          </Link>
        </div>
      </div>
    );
  }

  // Prepare chart data - Handle new Flask backend structure
  const clauses = analysisResult.clause_analysis || [];
  const riskCategories = analysisResult.risk_categories || {};
  const riskScore = analysisResult.overall_risk_score || 0;
  const riskLevel = analysisResult.risk_level || 'LOW';

  // Helper function to get unique entities and limit display
  const getUniqueEntities = (entities, label, showAll, limit = 4) => {
    if (!entities || !Array.isArray(entities)) return [];
    
    const filtered = entities.filter(entity => entity.label === label);
    const unique = filtered.reduce((acc, current) => {
      const exists = acc.find(item => item.text.toLowerCase() === current.text.toLowerCase());
      if (!exists) {
        acc.push(current);
      }
      return acc;
    }, []);
    
    return showAll ? unique : unique.slice(0, limit);
  };

  const persons = getUniqueEntities(analysisResult.entities, 'PERSON', showAllPersons);
  const organizations = getUniqueEntities(analysisResult.entities, 'ORG', showAllOrgs);
  const money = getUniqueEntities(analysisResult.entities, 'MONEY', showAllMoney);

  const allPersons = getUniqueEntities(analysisResult.entities, 'PERSON', true);
  const allOrgs = getUniqueEntities(analysisResult.entities, 'ORG', true);
  const allMoney = getUniqueEntities(analysisResult.entities, 'MONEY', true);
  
  const riskDistributionData = clauses.reduce((acc, clause) => {
    const level = clause.risk_score >= 80 ? 'HIGH' : clause.risk_score >= 50 ? 'MEDIUM' : 'LOW';
    acc[level] = (acc[level] || 0) + 1;
    return acc;
  }, { HIGH: 0, MEDIUM: 0, LOW: 0 });

  const pieData = Object.entries(riskDistributionData).map(([level, count]) => ({
    name: level,
    value: count,
    color: COLORS[level]
  }));

  const categoryData = Object.entries(riskCategories).reduce((acc, [category, data]) => {
    const score = data.score || 0;
    const level = score >= 80 ? 'HIGH' : score >= 50 ? 'MEDIUM' : 'LOW';
    
    if (!acc[category]) {
      acc[category] = { HIGH: 0, MEDIUM: 0, LOW: 0 };
    }
    acc[category][level] = 1;
    return acc;
  }, {});

  const barData = Object.entries(categoryData).map(([category, risks]) => {
    const total = risks.HIGH + risks.MEDIUM + risks.LOW;
    const categoryName = category.charAt(0).toUpperCase() + category.slice(1).replace('_', ' ');
    const categoryScore = riskCategories[category]?.score || 0;
    
    return {
      category: categoryName,
      HIGH: risks.HIGH,
      MEDIUM: risks.MEDIUM,
      LOW: risks.LOW,
      total,
      score: categoryScore,
      highPercentage: Math.round((risks.HIGH / total) * 100),
      mediumPercentage: Math.round((risks.MEDIUM / total) * 100),
      lowPercentage: Math.round((risks.LOW / total) * 100),
    };
  }).sort((a, b) => b.score - a.score); // Sort by risk score

  // Enhanced risk distribution for more meaningful insights
  const enhancedRiskData = barData.map(item => ({
    ...item,
    riskIndex: item.score / 100, // Use actual score as risk index
    criticalityLevel: item.score >= 80 ? 'Critical' : item.score >= 50 ? 'Moderate' : 'Low'
  }));

  // Custom tooltip for enhanced bar chart
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-900 mb-2">{`${label} Risks`}</p>
          <div className="space-y-1">
            <p className="text-red-600">
              <span className="w-3 h-3 bg-red-500 rounded-full inline-block mr-2"></span>
              High Risk: {data.HIGH} ({data.highPercentage}%)
            </p>
            <p className="text-orange-600">
              <span className="w-3 h-3 bg-orange-500 rounded-full inline-block mr-2"></span>
              Medium Risk: {data.MEDIUM} ({data.mediumPercentage}%)
            </p>
            <p className="text-green-600">
              <span className="w-3 h-3 bg-green-500 rounded-full inline-block mr-2"></span>
              Low Risk: {data.LOW} ({data.lowPercentage}%)
            </p>
            <hr className="my-2" />
            <p className="font-medium text-gray-700">Total Issues: {data.total}</p>
            <p className="text-sm text-gray-600">Risk Index: {data.riskIndex.toFixed(1)}/3.0</p>
          </div>
        </div>
      );
    }
    return null;
  };

  const riskScoreData = [
    {
      name: 'Risk Score',
      value: riskScore,
      fill: riskScore > 70 ? COLORS.HIGH : riskScore > 40 ? COLORS.MEDIUM : COLORS.LOW
    }
  ];

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Risk Intelligence Dashboard</h1>
        <p className="mt-2 text-lg text-gray-600">
          Analysis results for: <span className="font-medium">{filename}</span>
        </p>
      </div>

      {/* Executive Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                riskScore > 70 ? 'bg-red-100' : 
                riskScore > 40 ? 'bg-orange-100' : 'bg-green-100'
              }`}>
                <span className={`text-xl font-bold ${
                  riskScore > 70 ? 'text-red-600' : 
                  riskScore > 40 ? 'text-orange-600' : 'text-green-600'
                }`}>
                  {riskScore}%
                </span>
              </div>
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">Risk Score</h3>
              <p className="text-sm text-gray-600">Overall Assessment</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <ExclamationTriangleIcon className="h-8 w-8 text-red-500 mr-4" />
            <div>
              <h3 className="text-2xl font-bold text-gray-900">{analysisResult.risky_clauses || 0}</h3>
              <p className="text-sm text-gray-600">Risk Factors</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <DocumentTextIcon className="h-8 w-8 text-blue-500 mr-4" />
            <div>
              <h3 className="text-2xl font-bold text-gray-900">{analysisResult.total_clauses || 0}</h3>
              <p className="text-sm text-gray-600">Clauses Analyzed</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <span className={`risk-badge-${riskLevel.toLowerCase()} text-lg px-4 py-2`}>
              {riskLevel} Risk
            </span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Risk Score Gauge */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Overall Risk Assessment</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" data={riskScoreData}>
                <RadialBar dataKey="value" cornerRadius={10} />
                <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="text-3xl font-bold fill-gray-900">
                  {riskScore}%
                </text>
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Distribution */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Factor Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Enhanced Risk Analysis by Category */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        <div className="lg:col-span-2">
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Risk Distribution by Category</h3>
              <div className="flex items-center space-x-4 text-sm">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                  <span>High Risk</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-orange-500 rounded-full mr-2"></div>
                  <span>Medium Risk</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                  <span>Low Risk</span>
                </div>
              </div>
            </div>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={enhancedRiskData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis 
                    dataKey="category" 
                    tick={{ fontSize: 12 }}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="HIGH" stackId="a" fill="#ef4444" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="MEDIUM" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="LOW" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        
        {/* Risk Category Insights */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Category Insights</h3>
          <div className="space-y-4">
            {enhancedRiskData.slice(0, 4).map((category, index) => (
              <div key={category.category} className="border-l-4 border-indigo-500 pl-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-900">{category.category}</h4>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    category.criticalityLevel === 'Critical' ? 'bg-red-100 text-red-800' :
                    category.criticalityLevel === 'Moderate' ? 'bg-orange-100 text-orange-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {category.criticalityLevel}
                  </span>
                </div>
                <div className="text-sm text-gray-600 mb-2">
                  {category.total} issues found • Risk Index: {category.riskIndex.toFixed(1)}/3.0
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-green-500 via-orange-500 to-red-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(category.riskIndex / 3) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
            
            {enhancedRiskData.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <DocumentTextIcon className="h-12 w-12 mx-auto mb-2 text-gray-400" />
                <p>No risk data available</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Risk Trend and Severity Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Risk Severity Trend */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Severity Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={enhancedRiskData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis 
                  dataKey="category" 
                  tick={{ fontSize: 10 }}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip 
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
                          <p className="font-semibold text-gray-900">{label}</p>
                          <p className="text-indigo-600">Risk Index: {payload[0].value}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="riskIndex"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fill="url(#riskGradient)"
                />
                <defs>
                  <linearGradient id="riskGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.1}/>
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Comparison Metrics */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Assessment Summary</h3>
          <div className="space-y-6">
            {/* Overall Risk Score */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700">Contract Risk Level</span>
                <span className={`text-sm font-bold ${
                  riskScore > 70 ? 'text-red-600' : 
                  riskScore > 40 ? 'text-orange-600' : 'text-green-600'
                }`}>
                  {riskScore > 70 ? 'High Risk' : 
                   riskScore > 40 ? 'Medium Risk' : 'Low Risk'}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className={`h-3 rounded-full transition-all duration-500 ${
                    riskScore > 70 ? 'bg-red-500' : 
                    riskScore > 40 ? 'bg-orange-500' : 'bg-green-500'
                  }`}
                  style={{ width: `${riskScore}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Safe</span>
                <span>Risky</span>
              </div>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-2xl font-bold text-gray-900">{analysisResult.risky_clauses || 0}</div>
                <div className="text-sm text-gray-600">Total Issues</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-2xl font-bold text-gray-900">{Object.keys(categoryData).length}</div>
                <div className="text-sm text-gray-600">Risk Categories</div>
              </div>
            </div>

            {/* Risk Recommendations */}
            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">💡 Key Recommendations</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                {riskScore > 70 && (
                  <li>• Consider legal review before signing</li>
                )}
                {enhancedRiskData.find(cat => cat.category === 'Liability' && cat.HIGH > 0) && (
                  <li>• Review liability clauses carefully</li>
                )}
                {enhancedRiskData.find(cat => cat.category === 'Termination' && cat.HIGH > 0) && (
                  <li>• Negotiate termination conditions</li>
                )}
                <li>• Monitor high-risk categories closely</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Entity Recognition */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Key Entity Recognition</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="flex items-center mb-3">
              <UserGroupIcon className="h-5 w-5 text-blue-500 mr-2" />
              <h4 className="font-medium text-gray-900">Contracting Parties</h4>
            </div>
            {persons.length > 0 ? (
              <div>
                <ul className="space-y-1">
                  {persons.map((person, index) => (
                    <li key={index} className="text-sm text-gray-600">• {person.text}</li>
                  ))}
                </ul>
                {allPersons.length > 4 && (
                  <button
                    onClick={() => setShowAllPersons(!showAllPersons)}
                    className="text-xs text-blue-600 hover:text-blue-800 mt-2 font-medium"
                  >
                    {showAllPersons ? 'Show less' : `Show all ${allPersons.length} parties →`}
                  </button>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-500 italic">No individuals identified</p>
            )}
          </div>

          <div>
            <div className="flex items-center mb-3">
              <BuildingOfficeIcon className="h-5 w-5 text-green-500 mr-2" />
              <h4 className="font-medium text-gray-900">Organizations</h4>
            </div>
            {organizations.length > 0 ? (
              <div>
                <ul className="space-y-1">
                  {organizations.map((org, index) => (
                    <li key={index} className="text-sm text-gray-600">• {org.text}</li>
                  ))}
                </ul>
                {allOrgs.length > 4 && (
                  <button
                    onClick={() => setShowAllOrgs(!showAllOrgs)}
                    className="text-xs text-blue-600 hover:text-blue-800 mt-2 font-medium"
                  >
                    {showAllOrgs ? 'Show less' : `Show all ${allOrgs.length} organizations →`}
                  </button>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-500 italic">No organizations identified</p>
            )}
          </div>

          <div>
            <div className="flex items-center mb-3">
              <CurrencyDollarIcon className="h-5 w-5 text-orange-500 mr-2" />
              <h4 className="font-medium text-gray-900">Financial Terms</h4>
            </div>
            {money.length > 0 ? (
              <div>
                <ul className="space-y-1">
                  {money.map((amount, index) => (
                    <li key={index} className="text-sm text-gray-600">• {amount.text}</li>
                  ))}
                </ul>
                {allMoney.length > 4 && (
                  <button
                    onClick={() => setShowAllMoney(!showAllMoney)}
                    className="text-xs text-blue-600 hover:text-blue-800 mt-2 font-medium"
                  >
                    {showAllMoney ? 'Show less' : `Show all ${allMoney.length} amounts →`}
                  </button>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-500 italic">No monetary amounts identified</p>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Actions */}
      <div className="mt-8 flex flex-col sm:flex-row gap-4">
        <Link 
          to="/analysis" 
          className="btn-secondary flex items-center justify-center"
        >
          <DocumentTextIcon className="h-5 w-5 mr-2" />
          ← Back to Analysis
        </Link>
        
        <Link 
          to="/recommendations" 
          className="btn-primary flex items-center justify-center"
        >
          <LightBulbIcon className="h-5 w-5 mr-2" />
          View Recommendations →
        </Link>
      </div>
    </div>
  );
}