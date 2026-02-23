/**
 * Analysis Context for Legal Risk Analyzer
 * ========================================
 * 
 * This module provides React context for managing contract analysis state
 * throughout the application. It handles API communication, state management,
 * and provides a centralized way to access analysis results.
 * 
 * Features:
 * - Global state management for analysis results
 * - API integration with backend endpoints
 * - Loading and error states
 * - Settings management
 * - Performance optimizations with memoization
 * 
 * @author Hackmitten 2.0 Team
 * @version 1.0.0
 */

import React, { createContext, useContext, useReducer, useMemo, useCallback } from "react";

// Create the Analysis Context
const AnalysisContext = createContext();

// Initial state for the analysis context
const initialState = {
  // Analysis results from the backend
  analysisResult: null,
  // Name of the analyzed file
  filename: null,
  // Loading state during analysis
  isAnalyzing: false,
  // Error messages if analysis fails
  error: null,
  // User settings for the application
  settings: {
    // Risk threshold for highlighting issues
    riskThreshold: 70,
    // Whether to show entity extraction results
    showEntities: true,
    // Whether to show section classification results
    showSections: true,
    // Whether to show AI recommendations
    showSuggestions: true,
  },
};

/**
 * Reducer function for managing analysis state transitions
 * 
 * @param {Object} state - Current state
 * @param {Object} action - Action to perform
 * @returns {Object} New state
 */
function analysisReducer(state, action) {
  switch (action.type) {
    // Start analysis - set loading state
    case "START_ANALYSIS":
      return {
        ...state,
        isAnalyzing: true,
        error: null,
      };
    
    // Analysis completed successfully
    case "ANALYSIS_SUCCESS":
      return {
        ...state,
        analysisResult: action.payload.result,
        filename: action.payload.filename,
        isAnalyzing: false,
        error: null,
      };
    
    // Analysis failed with error
    case "ANALYSIS_ERROR":
      return {
        ...state,
        isAnalyzing: false,
        error: action.payload,
      };
    
    // Update user settings
    case "UPDATE_SETTINGS":
      return {
        ...state,
        settings: {
          ...state.settings,
          ...action.payload,
        },
      };
    
    // Clear current analysis results
    case "CLEAR_ANALYSIS":
      return {
        ...state,
        analysisResult: null,
        filename: null,
        error: null,
      };
    
    // Default case - return current state
    default:
      return state;
  }
}

/**
 * Analysis Provider component that wraps the application
 * and provides analysis context to all child components
 * 
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - Child components
 */
export function AnalysisProvider({ children }) {
  const [state, dispatch] = useReducer(analysisReducer, initialState);

  /**
   * Analyze a contract file by sending it to the backend API
   * with performance optimizations and error handling
   * 
   * @param {File} file - The contract file to analyze
   * @param {Object} options - Analysis options
   * @param {string} options.mode - Analysis mode ('default' or 'contract')
   * @returns {Promise<void>}
   */
  const analyzeContract = useCallback(async (file, options = {}) => {
    dispatch({ type: "START_ANALYSIS" });

    try {
      // Validate file size to prevent memory issues
      if (file.size > 50 * 1024 * 1024) { // 50MB limit
        throw new Error("File size exceeds 50MB limit. Please upload a smaller file.");
      }

      // Create FormData for file upload with performance optimizations
      const formData = new FormData();
      formData.append("file", file);
      if (options.mode) {
        formData.append("mode", options.mode);
      }

      // Make API call to backend with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout

      const response = await fetch("http://localhost:8000/analyze-contract/", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.detail || `HTTP error! status: ${response.status}`
        );
      }

      const data = await response.json();

      dispatch({
        type: "ANALYSIS_SUCCESS",
        payload: {
          result: data.analysis,
          filename: data.filename,
        },
      });
    } catch (error) {
      console.error("Analysis error:", error);
      
      // Handle different types of errors
      let errorMessage = "Failed to analyze contract.";
      
      if (error.name === "AbortError") {
        errorMessage = "Analysis timed out. Please try again with a smaller file.";
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      dispatch({
        type: "ANALYSIS_ERROR",
        payload: errorMessage,
      });
    }
  }, []);

  /**
   * Update user settings with memoization
   * 
   * @param {Object} newSettings - New settings to apply
   */
  const updateSettings = useCallback((newSettings) => {
    dispatch({
      type: "UPDATE_SETTINGS",
      payload: newSettings,
    });
  }, []);

  /**
   * Clear current analysis results
   */
  const clearAnalysis = useCallback(() => {
    dispatch({ type: "CLEAR_ANALYSIS" });
  }, []);

  // Memoize the context value to prevent unnecessary re-renders
  const contextValue = useMemo(() => ({
    ...state,
    analyzeContract,
    updateSettings,
    clearAnalysis,
  }), [state, analyzeContract, updateSettings, clearAnalysis]);

  return (
    <AnalysisContext.Provider value={contextValue}>
      {children}
    </AnalysisContext.Provider>
  );
}

/**
 * Custom hook to use the analysis context
 * 
 * @returns {Object} Analysis context value
 * @throws {Error} If used outside of AnalysisProvider
 */
export function useAnalysis() {
  const context = useContext(AnalysisContext);
  if (!context) {
    throw new Error("useAnalysis must be used within an AnalysisProvider");
  }
  return context;
}