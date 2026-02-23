import React, { useState, useEffect, useMemo } from "react";
import { useAnalysis } from "../utils/AnalysisContext";
import { Link } from "react-router-dom";
import jsPDF from "jspdf";
import {
  DocumentTextIcon,
  ExclamationTriangleIcon,
  LightBulbIcon,
  DocumentArrowDownIcon,
  ClipboardDocumentIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";

export default function Recommendations() {
  const { analysisResult, filename, settings, updateSettings } = useAnalysis();
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [expandedSuggestions, setExpandedSuggestions] = useState({});
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("RISK_DESC");

  // Initialize all suggestions as expanded by default
  useEffect(() => {
    if (
      analysisResult?.clause_analysis &&
      Array.isArray(analysisResult.clause_analysis)
    ) {
      const initialExpanded = {};
      analysisResult.clause_analysis.forEach((_, index) => {
        initialExpanded[index] = true; // Show all suggestions by default
      });
      setExpandedSuggestions(initialExpanded);
    }
  }, [analysisResult]);

  const toggleSuggestions = (index) => {
    setExpandedSuggestions((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  if (!analysisResult) {
    return (
      <div className="animate-fade-in">
        <div className="text-center py-12">
          <DocumentTextIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            No Analysis Data
          </h2>
          <p className="text-gray-600 mb-6">
            Upload and analyze a contract to view recommendations
          </p>
          <Link to="/analysis" className="btn-primary">
            Start Analysis
          </Link>
        </div>
      </div>
    );
  }

  // Derived filters and sorting - Always call useMemo at the top level
  const uniqueCategories = useMemo(() => {
    if (!analysisResult?.clause_analysis) return [];
    const set = new Set(
      analysisResult.clause_analysis.map((c) => c.risk_type).filter(Boolean)
    );
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [analysisResult]);

  const filteredClauses = useMemo(() => {
    let clauses = Array.isArray(analysisResult?.clause_analysis)
      ? [...analysisResult.clause_analysis]
      : [];

    const toLevel = (score) =>
      score >= 80 ? "HIGH" : score >= 50 ? "MEDIUM" : "LOW";

    if (riskFilter !== "ALL") {
      clauses = clauses.filter(
        (c) => toLevel(c.risk_score || 0) === riskFilter
      );
    }
    if (categoryFilter !== "ALL") {
      clauses = clauses.filter(
        (c) =>
          (c.risk_type || "").toLowerCase() === categoryFilter.toLowerCase()
      );
    }
    if (sortBy === "RISK_DESC") {
      clauses.sort((a, b) => (b.risk_score || 0) - (a.risk_score || 0));
    } else if (sortBy === "RISK_ASC") {
      clauses.sort((a, b) => (a.risk_score || 0) - (b.risk_score || 0));
    } else if (sortBy === "CATEGORY_AZ") {
      clauses.sort((a, b) =>
        (a.risk_type || "").localeCompare(b.risk_type || "")
      );
    }

    return clauses;
  }, [analysisResult, riskFilter, categoryFilter, sortBy]);

  const generateReplacementSuggestions = (clause) => {
    // Use AI replacement if available, otherwise fall back to default suggestions
    if (clause.ai_replacement) {
      return [clause.ai_replacement.suggested_replacement];
    }

    // Fallback to default suggestions by risk type
    const riskType = clause.risk_type;
    const suggestions = {
      liability: [
        "Liability shall be limited to direct damages only, excluding consequential, incidental, or punitive damages.",
        "Total liability under this agreement shall not exceed the amount paid under this contract in the twelve months preceding the claim.",
        "Each party's liability shall be limited to proven direct damages, capped at [specific amount].",
      ],
      termination: [
        "Either party may terminate this agreement with thirty (30) days written notice.",
        "This agreement may be terminated by either party upon material breach, provided the breaching party is given thirty (30) days to cure such breach.",
        "Termination requires sixty (60) days advance written notice, except in cases of material breach or insolvency.",
      ],
      confidentiality: [
        "Confidentiality obligations shall remain in effect for five (5) years following termination of this agreement.",
        "Confidential information excludes publicly available information and information independently developed.",
        "Confidentiality obligations apply only to information specifically marked as confidential and shall expire after three (3) years.",
      ],
      payment_terms: [
        "Payment terms shall be Net 30 days from invoice date, with late fees not to exceed 1.5% per month.",
        "Disputed amounts may be withheld pending resolution, with interest accruing only on undisputed amounts.",
        "Payment shall be due within thirty (30) days, with reasonable dispute resolution procedures for contested invoices.",
      ],
      indemnity: [
        "Indemnification shall be mutual and limited to third-party claims arising from each party's gross negligence or willful misconduct.",
        "Indemnification obligations shall be limited to direct damages and exclude consequential damages.",
        "Each party shall indemnify the other only for claims directly resulting from breach of this agreement, subject to reasonable caps.",
      ],
      intellectual_property: [
        "Intellectual property rights shall remain with the creating party, with limited license granted for contract purposes only.",
        "Work product created under this agreement shall be jointly owned, with each party retaining rights to pre-existing IP.",
        "IP assignment shall be limited to work specifically created for this project, excluding pre-existing and independently developed IP.",
      ],
    };

    return (
      suggestions[riskType] || [
        "Consider adding mutual protections and balanced terms for both parties.",
        "Include specific limitations, timeframes, and reasonable exceptions to broad obligations.",
        "Ensure terms are proportionate to the contract value and business relationship.",
      ]
    );
  };

  const generateTextSummary = () => {
    return `# LEGAL RISK ANALYSIS REPORT

## Executive Summary
- **Document:** ${filename}
- **Risk Score:** ${analysisResult.overall_risk_score || 0}%
- **Risk Classification:** ${analysisResult.risk_level || "N/A"}
- **Risk Factors Identified:** ${analysisResult.risky_clauses || 0}
- **Clauses Analyzed:** ${analysisResult.total_clauses || 0}

## Analysis Overview
This contract has been analyzed for potential legal risks using AI-powered analysis.

## Strategic Recommendations
${(analysisResult.suggestions && Array.isArray(analysisResult.suggestions)
  ? analysisResult.suggestions
  : []
)
  .map((rec, i) => `${i + 1}. ${rec}`)
  .join("\n")}

## Risk Factors Detail
${(analysisResult.clause_analysis &&
Array.isArray(analysisResult.clause_analysis)
  ? analysisResult.clause_analysis
  : []
)
  .map(
    (clause, i) => `
### Risk Factor #${i + 1} - ${clause.risk_type || "General"} Risk
**Risk Score:** ${clause.risk_score || 0}/100
**Clause:** ${clause.clause}
**Explanation:** ${clause.explanation}
`
  )
  .join("\n")}
`;
  };

  const exportToCSV = () => {
    const rows = [];
    const header = [
      "Index",
      "Risk Level",
      "Risk Score",
      "Category",
      "Clause",
      "Explanation",
      "AI Original",
      "AI Suggested",
      "AI Explanation",
      "AI Risk Reduction",
    ];
    rows.push(header);

    const clauses = Array.isArray(analysisResult?.clause_analysis)
      ? analysisResult.clause_analysis
      : [];
    const toLevel = (score) =>
      score >= 80 ? "HIGH" : score >= 50 ? "MEDIUM" : "LOW";

    clauses.forEach((clause, idx) => {
      const ai = clause.ai_replacement || {};
      const line = [
        String(idx + 1),
        toLevel(clause.risk_score || 0),
        String(clause.risk_score || 0),
        clause.risk_type || "",
        (clause.clause || "").replace(/\n/g, " ").replace(/"/g, '""'),
        (clause.explanation || "").replace(/\n/g, " ").replace(/"/g, '""'),
        (ai.original_text || "").replace(/\n/g, " ").replace(/"/g, '""'),
        (ai.suggested_replacement || "")
          .replace(/\n/g, " ")
          .replace(/"/g, '""'),
        (ai.explanation || "").replace(/\n/g, " ").replace(/"/g, '""'),
        ai.risk_reduction != null ? String(ai.risk_reduction) : "",
      ];
      rows.push(line);
    });

    const csv = rows
      .map((r) => r.map((v) => `"${v}"`).join(","))
      .join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Risk_Analysis_${(filename || "document").replace(
      /\.[^/.]+$/,
      ""
    )}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(generateTextSummary());
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  const exportToPDF = () => {
    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 20;
    const maxWidth = pageWidth - 2 * margin;
    let yPosition = margin;

    // Helper function to add text with word wrapping
    const addText = (text, fontSize = 12, isBold = false) => {
      pdf.setFontSize(fontSize);
      if (isBold) {
        pdf.setFont(undefined, "bold");
      } else {
        pdf.setFont(undefined, "normal");
      }

      const lines = pdf.splitTextToSize(text, maxWidth);

      // Check if we need a new page
      if (yPosition + lines.length * fontSize * 0.5 > pageHeight - margin) {
        pdf.addPage();
        yPosition = margin;
      }

      pdf.text(lines, margin, yPosition);
      yPosition += lines.length * fontSize * 0.5 + 5;
    };

    // Title
    addText("LEGAL RISK ANALYSIS REPORT", 20, true);
    yPosition += 10;

    // Executive Summary
    addText("EXECUTIVE SUMMARY", 16, true);
    addText(`Document: ${filename}`);
    addText(`Risk Score: ${analysisResult.overall_risk_score || 0}%`);
    addText(`Risk Classification: ${analysisResult.risk_level || "N/A"}`);
    addText(`Risk Factors Identified: ${analysisResult.risky_clauses || 0}`);
    addText(`Clauses Analyzed: ${analysisResult.total_clauses || 0}`);
    yPosition += 10;

    // Strategic Recommendations
    addText("STRATEGIC RECOMMENDATIONS", 16, true);
    if (
      analysisResult.suggestions &&
      Array.isArray(analysisResult.suggestions)
    ) {
      analysisResult.suggestions.forEach((rec, i) => {
        addText(`${i + 1}. ${rec}`);
      });
    }
    yPosition += 10;

    // Risk Factors Detail
    addText("RISK FACTORS DETAIL", 16, true);
    if (
      analysisResult.clause_analysis &&
      Array.isArray(analysisResult.clause_analysis)
    ) {
      analysisResult.clause_analysis.forEach((clause, i) => {
        addText(
          `Risk Factor #${i + 1} - ${(
            clause.risk_type || "General"
          ).toUpperCase()} RISK`,
          14,
          true
        );
        addText(`Risk Score: ${clause.risk_score || 0}/100`);
        addText(`Clause: "${clause.clause}"`);
        addText(`Explanation: ${clause.explanation}`);

        // Add AI replacement if available
        if (clause.ai_replacement) {
          addText("AI REPLACEMENT SUGGESTION:", 12, true);
          addText(`Original Issue: "${clause.ai_replacement.original_text}"`);
          addText(
            `Suggested Replacement: "${clause.ai_replacement.suggested_replacement}"`
          );
          addText(`Explanation: ${clause.ai_replacement.explanation}`);
          addText(`Risk Reduction: -${clause.ai_replacement.risk_reduction}%`);
        }
        yPosition += 10;
      });
    }

    // Save the PDF
    const fileName = `Risk_Analysis_${filename.replace(/\.[^/.]+$/, "")}_${
      new Date().toISOString().split("T")[0]
    }.pdf`;
    pdf.save(fileName);
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Strategic Recommendations
        </h1>
        <p className="mt-2 text-lg text-gray-600">
          AI-powered insights and actionable recommendations for:{" "}
          <span className="font-medium">{filename}</span>
        </p>
      </div>

      {/* Executive Summary */}
      <div className="card mb-8">
        <div className="flex items-start">
          <DocumentTextIcon className="h-6 w-6 text-blue-500 mt-1 mr-3 flex-shrink-0" />
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900 mb-3">
              Executive Summary
            </h2>
            <div className="prose max-w-none">
              <p className="text-gray-700 leading-relaxed">
                This contract analysis has identified several areas of concern
                and provides strategic recommendations for risk mitigation. The
                analysis covers liability, termination, confidentiality, and
                other key legal provisions.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="card">
          <div className="flex items-center">
            <div className="ml-0">
              <h3 className="text-sm text-gray-600">Overall Risk</h3>
              <div className="text-2xl font-bold text-gray-900">
                {analysisResult.overall_risk_score || 0}%
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center">
            <div className="ml-0">
              <h3 className="text-sm text-gray-600">Risk Level</h3>
              <span
                className={`risk-badge-${(
                  analysisResult.risk_level || "low"
                ).toLowerCase()} text-base px-3 py-1`}
              >
                {analysisResult.risk_level || "LOW"} Risk
              </span>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center">
            <div className="ml-0">
              <h3 className="text-sm text-gray-600">Risk Factors</h3>
              <div className="text-2xl font-bold text-gray-900">
                {analysisResult.risky_clauses || 0}
              </div>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center">
            <div className="ml-0">
              <h3 className="text-sm text-gray-600">Clauses Analyzed</h3>
              <div className="text-2xl font-bold text-gray-900">
                {analysisResult.total_clauses || 0}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="card mb-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Risk Level
            </label>
            <select
              className="input"
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
            >
              <option value="ALL">All</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Category
            </label>
            <select
              className="input"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="ALL">All</option>
              {uniqueCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Sort By
            </label>
            <select
              className="input"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="RISK_DESC">Risk Score (High → Low)</option>
              <option value="RISK_ASC">Risk Score (Low → High)</option>
              <option value="CATEGORY_AZ">Category (A → Z)</option>
            </select>
          </div>
          <div className="flex items-end">
            <label className="inline-flex items-center space-x-2">
              <input
                type="checkbox"
                className="form-checkbox h-4 w-4 text-indigo-600"
                checked={!!settings?.showSuggestions}
                onChange={(e) =>
                  updateSettings?.({ showSuggestions: e.target.checked })
                }
              />
              <span className="text-sm text-gray-700">
                Show AI/Fallback Suggestions
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Strategic Recommendations */}
      <div className="card mb-8">
        <div className="flex items-start">
          <LightBulbIcon className="h-6 w-6 text-orange-500 mt-1 mr-3 flex-shrink-0" />
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Strategic Action Items
            </h2>
            <ul className="list-disc pl-6 space-y-3">
              {(analysisResult.suggestions &&
              Array.isArray(analysisResult.suggestions)
                ? analysisResult.suggestions
                : []
              ).map((recommendation, index) => (
                <li
                  key={index}
                  className="text-gray-800 leading-relaxed break-words"
                >
                  {recommendation}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Detailed Risk Factors */}
      <div className="card mb-8">
        <div className="flex items-start">
          <ExclamationTriangleIcon className="h-6 w-6 text-red-500 mt-1 mr-3 flex-shrink-0" />
          <div className="flex-1">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Identified Risk Factors
            </h2>
            <div className="space-y-6">
              {filteredClauses.map((clause, index) => {
                const riskLevel =
                  clause.risk_score >= 80
                    ? "HIGH"
                    : clause.risk_score >= 50
                    ? "MEDIUM"
                    : "LOW";
                return (
                  <div
                    key={index}
                    className={`border-l-4 p-6 rounded-r-lg ${
                      riskLevel === "HIGH"
                        ? "border-red-400 bg-red-50"
                        : riskLevel === "MEDIUM"
                        ? "border-orange-400 bg-orange-50"
                        : "border-green-400 bg-green-50"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-lg font-semibold text-gray-900">
                        Risk Factor #{index + 1}
                      </h3>
                      <span className={`risk-badge-${riskLevel.toLowerCase()}`}>
                        {riskLevel} Risk ({clause.risk_score}/100)
                      </span>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <span className="text-sm font-medium text-gray-500">
                          Category:
                        </span>
                        <p className="text-gray-700">
                          {(clause.risk_type || "general")
                            .charAt(0)
                            .toUpperCase() +
                            (clause.risk_type || "general").slice(1)}
                        </p>
                      </div>

                      <div>
                        <span className="text-sm font-medium text-gray-500">
                          Identified Clause:
                        </span>
                        <p className="text-gray-700 italic">
                          "{clause.clause}"
                        </p>
                      </div>

                      <div>
                        <span className="text-sm font-medium text-gray-500">
                          Risk Assessment:
                        </span>
                        <p className="text-gray-700">{clause.explanation}</p>
                      </div>

                      <div>
                        {settings?.showSuggestions && (
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium text-gray-500">
                                AI-Powered Replacement Suggestions:
                              </span>
                              <button
                                onClick={() => toggleSuggestions(index)}
                                className="text-sm text-blue-600 hover:text-blue-800 underline"
                              >
                                {expandedSuggestions[index]
                                  ? "Hide AI Suggestions"
                                  : "Show AI Suggestions"}
                              </button>
                            </div>

                            {expandedSuggestions[index] && (
                              <div className="mt-3 space-y-3">
                                {/* AI-Generated Replacement */}
                                {clause.ai_replacement && (
                                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                    <div className="flex items-start justify-between mb-2">
                                      <span className="text-sm font-semibold text-blue-800">
                                        🤖 AI Recommendation
                                      </span>
                                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                                        Risk Reduction: -
                                        {clause.ai_replacement.risk_reduction}%
                                      </span>
                                    </div>
                                    <div className="mb-3">
                                      <span className="text-xs font-medium text-blue-600">
                                        Original Issue:
                                      </span>
                                      <p className="text-sm text-blue-700 italic">
                                        "{clause.ai_replacement.original_text}"
                                      </p>
                                    </div>
                                    <div className="mb-3">
                                      <span className="text-xs font-medium text-blue-600">
                                        Suggested Replacement:
                                      </span>
                                      <p className="text-sm text-blue-800 font-medium whitespace-pre-line break-words">
                                        "
                                        {
                                          clause.ai_replacement
                                            .suggested_replacement
                                        }
                                        "
                                      </p>
                                    </div>
                                    <div className="mb-3">
                                      <span className="text-xs font-medium text-blue-600">
                                        Explanation:
                                      </span>
                                      <p className="text-sm text-blue-700 leading-relaxed break-words">
                                        {clause.ai_replacement.explanation}
                                      </p>
                                    </div>
                                    <button
                                      className="text-xs text-blue-600 hover:text-blue-800 underline"
                                      onClick={() => {
                                        navigator.clipboard.writeText(
                                          clause.ai_replacement
                                            .suggested_replacement
                                        );
                                      }}
                                    >
                                      📋 Copy AI Suggestion
                                    </button>
                                  </div>
                                )}

                                {/* Fallback suggestions */}
                                <ul className="list-disc pl-6 space-y-2">
                                  {generateReplacementSuggestions(clause).map(
                                    (suggestion, suggIndex) => (
                                      <li
                                        key={suggIndex}
                                        className="text-sm text-green-900 leading-relaxed break-words"
                                      >
                                        <div className="flex items-start justify-between gap-3">
                                          <span className="italic flex-1">
                                            "{suggestion}"
                                          </span>
                                          <button
                                            className="text-xs text-green-600 hover:text-green-800 underline whitespace-nowrap flex-shrink-0"
                                            onClick={() => {
                                              navigator.clipboard.writeText(
                                                suggestion
                                              );
                                            }}
                                          >
                                            Copy
                                          </button>
                                        </div>
                                      </li>
                                    )
                                  )}
                                </ul>
                              </div>
                            )}

                            {!expandedSuggestions[index] && (
                              <div className="mt-2 text-sm text-gray-600 italic">
                                {clause.ai_replacement
                                  ? "🤖 AI-powered replacement available • Click to view intelligent suggestions"
                                  : `Click to see ${
                                      generateReplacementSuggestions(clause)
                                        .length
                                    } alternative clause options`}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Export Options */}
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">
          Export & Documentation
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={copyToClipboard}
            className="btn-secondary flex items-center justify-center"
          >
            {copiedSummary ? (
              <>
                <CheckCircleIcon className="h-5 w-5 mr-2 text-green-500" />
                Copied!
              </>
            ) : (
              <>
                <ClipboardDocumentIcon className="h-5 w-5 mr-2" />
                Copy Analysis Summary
              </>
            )}
          </button>

          <button
            onClick={exportToPDF}
            className="btn-primary flex items-center justify-center"
          >
            <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
            Export to PDF
          </button>
          <button
            onClick={exportToCSV}
            className="btn-secondary flex items-center justify-center"
          >
            <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
            Export CSV
          </button>
        </div>

        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-700">
            <strong>Pro Tip:</strong> Use "Copy Analysis Summary" for quick
            sharing or "Export to PDF" to generate a professional report with
            all findings, AI replacement suggestions, and risk assessments
            formatted for legal review.
          </p>
        </div>

        {/* Navigation Actions */}
        <div className="mt-8 flex flex-col sm:flex-row gap-4">
          <Link
            to="/risk-dashboard"
            className="btn-secondary flex items-center justify-center"
          >
            <DocumentTextIcon className="h-5 w-5 mr-2" />← Back to Risk
            Dashboard
          </Link>

          <Link
            to="/analysis"
            className="btn-primary flex items-center justify-center"
          >
            <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
            Analyze New Contract →
          </Link>
        </div>
      </div>
    </div>
  );
}
