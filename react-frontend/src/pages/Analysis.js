import React, { useState, useCallback, useEffect } from "react";
import { useAnalysis } from "../utils/AnalysisContext";
import { useNavigate } from "react-router-dom";
import {
  DocumentTextIcon,
  CloudArrowUpIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  InformationCircleIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";

export default function Analysis() {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [pastedText, setPastedText] = useState("");
  const [analysisMethod, setAnalysisMethod] = useState("file"); // 'file' or 'text'
  const [deepAnalysis, setDeepAnalysis] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const { analyzeContract, isAnalyzing, error } = useAnalysis();
  const navigate = useNavigate();

  // Reset success message when file or text changes
  useEffect(() => {
    if (selectedFile || pastedText) {
      setShowSuccess(false);
    }
  }, [selectedFile, pastedText]);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
        setAnalysisMethod("file");
        setPastedText("");
      }
    }
  }, []);

  const validateFile = (file) => {
    const validTypes = ["text/plain", "application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    const validExtensions = [".txt", ".pdf", ".docx"];
    const extension = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();
    
    if (!validTypes.includes(file.type) && !validExtensions.includes(extension)) {
      alert("Invalid file type. Please upload a TXT, PDF, or DOCX file.");
      return false;
    }
    
    if (file.size > 50 * 1024 * 1024) { // 50MB limit
      alert("File size exceeds 50MB limit. Please upload a smaller file.");
      return false;
    }
    
    return true;
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (validateFile(file)) {
        setSelectedFile(file);
        setAnalysisMethod("file");
        setPastedText("");
      }
    }
  };

  const handleAnalyze = async () => {
    if (analysisMethod === "file" && selectedFile) {
      await analyzeContract(selectedFile, {
        mode: deepAnalysis ? "contract" : "default",
      });
      if (!error) {
        setShowSuccess(true);
        setTimeout(() => {
          navigate("/risk-dashboard");
        }, 1500);
      }
    } else if (analysisMethod === "text" && pastedText.trim()) {
      // Create a mock file from text for analysis
      const textFile = new File([pastedText], "pasted-contract.txt", {
        type: "text/plain",
      });
      await analyzeContract(textFile, {
        mode: deepAnalysis ? "contract" : "default",
      });
      if (!error) {
        setShowSuccess(true);
        setTimeout(() => {
          navigate("/risk-dashboard");
        }, 1500);
      }
    }
  };

  const handleTextChange = (e) => {
    setPastedText(e.target.value);
    if (e.target.value.trim()) {
      setAnalysisMethod("text");
      setSelectedFile(null);
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    setPastedText("");
    setAnalysisMethod("file");
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Contract Analysis</h1>
        <p className="mt-2 text-lg text-gray-600">
          Upload your contract document for AI-powered risk assessment
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Section */}
        <div className="lg:col-span-2">
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              Document Upload
            </h2>

            {/* File Upload Area */}
            <div
              className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors duration-200 ${
                dragActive
                  ? "border-primary-400 bg-primary-50"
                  : selectedFile
                  ? "border-green-400 bg-green-50"
                  : "border-gray-300 hover:border-gray-400"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <input
                type="file"
                accept=".txt,.pdf,.docx"
                onChange={handleFileSelect}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                disabled={isAnalyzing}
              />

              {selectedFile ? (
                <div className="space-y-4">
                  <CheckCircleIcon className="h-12 w-12 text-green-500 mx-auto" />
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">
                      {selectedFile.name}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {formatFileSize(selectedFile.size)} •{" "}
                      {selectedFile.type || "Unknown type"}
                    </p>
                  </div>
                  <button
                    onClick={handleClear}
                    className="text-sm text-gray-500 hover:text-gray-700"
                    disabled={isAnalyzing}
                  >
                    Remove file
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <CloudArrowUpIcon className="h-12 w-12 text-gray-400 mx-auto" />
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">
                      Drop your contract here, or click to browse
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">
                      Supports TXT, PDF, DOCX (Max 50MB)
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* File Info */}
            {selectedFile && (
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <h3 className="font-medium text-gray-900 mb-2">
                  Document Information
                </h3>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Name:</span>
                    <p className="font-medium truncate">{selectedFile.name}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Size:</span>
                    <p className="font-medium">
                      {formatFileSize(selectedFile.size)}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-500">Type:</span>
                    <p className="font-medium">
                      {selectedFile.type.split("/")[1]?.toUpperCase() ||
                        "Unknown"}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* OR Divider */}
            <div className="my-8 flex items-center">
              <div className="flex-1 border-t border-gray-300"></div>
              <div className="px-4 text-sm text-gray-500 font-medium">OR</div>
              <div className="flex-1 border-t border-gray-300"></div>
            </div>

            {/* Text Paste Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Paste Contract Text
              </h3>
              <p className="text-sm text-gray-600">
                Copy and paste your terms and conditions directly for quick
                analysis
              </p>

              <div className="relative">
                <textarea
                  value={pastedText}
                  onChange={handleTextChange}
                  placeholder="Paste your contract terms and conditions here..."
                  rows={8}
                  disabled={isAnalyzing}
                  className={`w-full px-4 py-3 border rounded-lg resize-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors ${
                    pastedText.trim()
                      ? "border-green-400 bg-green-50"
                      : "border-gray-300"
                  } ${isAnalyzing ? "opacity-50 cursor-not-allowed" : ""}`}
                />

                {/* Character count */}
                <div className="absolute bottom-3 right-3 text-xs text-gray-500">
                  {pastedText.length} characters
                </div>
              </div>

              {/* Text Info */}
              {pastedText.trim() && (
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-start">
                    <DocumentTextIcon className="h-5 w-5 text-blue-500 mt-0.5 mr-3 flex-shrink-0" />
                    <div>
                      <h4 className="font-medium text-blue-900">
                        Text Ready for Analysis
                      </h4>
                      <p className="text-sm text-blue-700 mt-1">
                        {pastedText.split(/\s+/).length} words •{" "}
                        {pastedText.length} characters
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Success Message */}
            {showSuccess && (
              <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex">
                  <CheckCircleIcon className="h-5 w-5 text-green-400" />
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-green-800">
                      Analysis Complete!
                    </h3>
                    <p className="mt-1 text-sm text-green-700">
                      Redirecting to results...
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex">
                  <ExclamationTriangleIcon className="h-5 w-5 text-red-400" />
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">
                      Analysis Error
                    </h3>
                    <p className="mt-1 text-sm text-red-700">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Analyze Button */}
            <div className="mt-8 flex justify-center">
              <button
                onClick={handleAnalyze}
                disabled={(!selectedFile && !pastedText.trim()) || isAnalyzing}
                className={`btn-primary flex items-center px-8 py-3 ${
                  (!selectedFile && !pastedText.trim()) || isAnalyzing
                    ? "opacity-50 cursor-not-allowed"
                    : ""
                }`}
              >
                {isAnalyzing ? (
                  <>
                    <ClockIcon className="h-5 w-5 mr-2 animate-spin" />
                    Analyzing Contract...
                  </>
                ) : (
                  <>
                    <DocumentTextIcon className="h-5 w-5 mr-2" />
                    Initiate Analysis
                  </>
                )}
              </button>
            </div>

            {/* Deep Analysis Toggle */}
            <div className="mt-6 flex items-center justify-center">
              <label className="inline-flex items-center space-x-3 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={deepAnalysis}
                  onChange={(e) => setDeepAnalysis(e.target.checked)}
                  className="h-4 w-4 text-indigo-600 border-gray-300 rounded"
                  disabled={isAnalyzing}
                />
                <span>Deep analysis (slower, more comprehensive)</span>
              </label>
            </div>

            {/* Info about analysis modes */}
            <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex">
                <InformationCircleIcon className="h-5 w-5 text-blue-400 flex-shrink-0" />
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-blue-800">
                    Analysis Modes
                  </h3>
                  <p className="mt-1 text-sm text-blue-700">
                    <span className="font-medium">Standard:</span> Quick analysis with basic risk detection
                    <br />
                    <span className="font-medium">Deep:</span> Comprehensive analysis with advanced pattern matching
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Analysis Features Sidebar */}
        <div className="space-y-6">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Analysis Features
            </h3>
            <div className="space-y-4">
              <div className="flex items-start">
                <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mt-0.5 mr-3 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-gray-900">Risk Assessment</h4>
                  <p className="text-sm text-gray-600">
                    Clause-level risk scoring and regulatory compliance
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <DocumentTextIcon className="h-5 w-5 text-blue-500 mt-0.5 mr-3 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-gray-900">
                    Entity Extraction
                  </h4>
                  <p className="text-sm text-gray-600">
                    Automated identification of parties, dates, and terms
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <CheckCircleIcon className="h-5 w-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-gray-900">
                    Smart Recommendations
                  </h4>
                  <p className="text-sm text-gray-600">
                    AI-powered alternative clauses and improvements
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <ArrowPathIcon className="h-5 w-5 text-purple-500 mt-0.5 mr-3 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-gray-900">
                    Continuous Updates
                  </h4>
                  <p className="text-sm text-gray-600">
                    Regular model improvements and new risk patterns
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Supported Formats
            </h3>
            <div className="space-y-2">
              <div className="flex items-center">
                <span className="w-12 h-8 bg-red-100 text-red-800 rounded text-xs font-medium flex items-center justify-center mr-3">
                  PDF
                </span>
                <span className="text-sm text-gray-600">
                  Portable Document Format
                </span>
              </div>
              <div className="flex items-center">
                <span className="w-12 h-8 bg-blue-100 text-blue-800 rounded text-xs font-medium flex items-center justify-center mr-3">
                  DOCX
                </span>
                <span className="text-sm text-gray-600">
                  Microsoft Word Document
                </span>
              </div>
              <div className="flex items-center">
                <span className="w-12 h-8 bg-gray-100 text-gray-800 rounded text-xs font-medium flex items-center justify-center mr-3">
                  TXT
                </span>
                <span className="text-sm text-gray-600">
                  Plain Text Document
                </span>
              </div>
            </div>
          </div>

          {/* Analysis Tips */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Analysis Tips
            </h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-start">
                <span className="text-green-500 mr-2">•</span>
                <span>Upload clean, readable contracts for best results</span>
              </li>
              <li className="flex items-start">
                <span className="text-green-500 mr-2">•</span>
                <span>Use deep analysis for complex legal documents</span>
              </li>
              <li className="flex items-start">
                <span className="text-green-500 mr-2">•</span>
                <span>Review all high-risk clauses with legal counsel</span>
              </li>
              <li className="flex items-start">
                <span className="text-green-500 mr-2">•</span>
                <span>Consider jurisdiction-specific regulations</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}