"""
AI-Based Legal Risk Analyzer - Contract Analysis Engine
=====================================================

This module provides the core contract analysis functionality for the Legal Risk Analyzer.
It uses NLP techniques to detect risky clauses, extract entities, and classify contract sections.

Key Features:
- Risk pattern detection using regex patterns
- Named Entity Recognition (NER) with spaCy
- Clause classification and risk scoring
- Alternative clause suggestions
- Section categorization

Author: Hackmitten 2.0 Team
Version: 1.0.0
"""

import re
import logging
from typing import Dict, List, Tuple
import hashlib
import json
import os
from functools import lru_cache

# Configure logging for better debugging and monitoring
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Try to import optional dependencies with graceful fallback
try:
    import spacy
except ImportError:
    spacy = None
    logger.warning("spaCy not available for entity extraction")

try:
    from transformers import pipeline
except ImportError:
    pipeline = None
    logger.warning("Transformers not available for sentiment analysis")

try:
    import numpy as np
except ImportError:
    np = None
    logger.warning("NumPy not available")

class ContractAnalyzer:
    """
    Main class for analyzing contracts and detecting legal risks.
    
    This class provides comprehensive contract analysis capabilities including:
    - Risk clause detection using pattern matching
    - Named entity extraction
    - Section classification
    - Risk scoring and categorization
    - Alternative clause suggestions
    
    Attributes:
        nlp: spaCy NLP model for entity extraction
        sentiment_analyzer: Transformer pipeline for sentiment analysis
        risk_patterns: Dictionary of regex patterns for risk detection
        alternatives: Dictionary of alternative clause suggestions
    """
    
    def __init__(self):
        """
        Initialize the ContractAnalyzer with NLP models and risk patterns.
        
        Loads spaCy model for Named Entity Recognition and initializes
        risk detection patterns for various legal categories.
        """
        # Load spaCy model for NER
        self.nlp = None
        try:
            if spacy:
                self.nlp = spacy.load("en_core_web_sm")
                logger.info("spaCy model loaded successfully")
        except OSError:
            logger.warning("spaCy model not found. Install with: python -m spacy download en_core_web_sm")
        
        # Initialize sentiment analysis pipeline with error handling
        self.sentiment_analyzer = None
        try:
            if pipeline:
                self.sentiment_analyzer = pipeline("sentiment-analysis", return_all_scores=False)
                logger.info("Sentiment analyzer loaded successfully")
        except Exception as e:
            logger.warning("Could not load sentiment analyzer: %s", e)
        
        # Enhanced risk patterns and keywords with more comprehensive detection
        # These patterns are used to identify potentially problematic clauses
        # in various legal categories
        self.risk_patterns = {
            "liability": [
                r"unlimited liability", r"personal liability", r"joint and several liability",
                r"indemnify.*against.*all.*claims", r"hold harmless.*from.*any.*liability",
                r"liable for.*all.*damages", r"assume.*all.*risk", r"full responsibility",
                r"entire liability", r"complete indemnification", r"without limitation.*liability"
            ],
            "termination": [
                r"terminate.*without.*cause", r"immediate termination", r"terminate.*at.*will",
                r"no notice.*termination", r"forfeit.*all.*rights", r"no refund.*upon.*termination",
                r"cancel.*at any time", r"end this agreement immediately", r"terminate without penalty"
            ],
            "confidentiality": [
                r"perpetual.*confidentiality", r"unlimited.*confidentiality", 
                r"confidential.*in.*perpetuity", r"non-disclosure.*indefinitely",
                r"confidential.*forever", r"secrecy.*indefinitely", r"non-disclosure.*perpetual"
            ],
            "payment_terms": [
                r"payment.*in.*advance", r"non-refundable", r"penalty.*for.*late.*payment",
                r"interest.*on.*overdue", r"immediate.*payment.*due", r"payable upon receipt",
                r"full payment.*upfront", r"no refund.*under any circumstances"
            ],
            "intellectual_property": [
                r"assign.*all.*rights", r"work.*for.*hire", r"no.*ownership.*rights",
                r"transfer.*all.*ip", r"waive.*moral.*rights", r"exclusive ownership",
                r"all rights.*vested", r"complete assignment.*ip"
            ],
            "indemnity": [
                r"indemnify.*from.*all", r"defend.*against.*any.*claim", 
                r"hold.*harmless.*from.*any", r"broad.*indemnification",
                r"unlimited.*indemnity", r"full.*indemnification", r"complete.*protection"
            ],
            "force_majeure": [
                r"force majeure.*includes.*acts of god", r"no limitation.*force majeure",
                r"extended force majeure", r"broad force majeure definition"
            ],
            "dispute_resolution": [
                r"exclusive jurisdiction.*distant court", r"waive.*right.*to.*jury.*trial",
                r"mandatory.*arbitration.*without.*appeal", r"arbitration.*final.*binding"
            ]
        }
        
        # Enhanced alternative suggestions for risky clauses
        # These provide safer alternatives for each risk category
        self.alternatives = {
            "liability": [
                "Limit liability to the amount paid under this agreement",
                "Exclude liability for indirect or consequential damages",
                "Cap liability at a reasonable amount (e.g., $10,000 or contract value)",
                "Make liability mutual for both parties",
                "Include specific exclusions for certain types of damages"
            ],
            "termination": [
                "Require 30-60 days written notice for termination",
                "Allow termination only for material breach after cure period",
                "Provide for pro-rated refunds upon early termination",
                "Include specific grounds for termination",
                "Add transition assistance requirements"
            ],
            "confidentiality": [
                "Limit confidentiality period to 3-5 years",
                "Define specific information that is confidential",
                "Include standard exceptions for public information",
                "Add return/destroy obligations for confidential materials",
                "Specify permitted uses of confidential information"
            ],
            "payment_terms": [
                "Net 30 payment terms with early payment discount",
                "Milestone-based payments tied to deliverables",
                "Include dispute resolution before payment penalties",
                "Add reasonable late fee limits (e.g., 1.5% per month)",
                "Include payment dispute resolution process"
            ],
            "intellectual_property": [
                "Retain ownership with limited license grant",
                "Specify joint ownership for collaborative work",
                "Include provisions for derivative works",
                "Add attribution requirements where applicable",
                "Define background vs. foreground IP clearly"
            ],
            "indemnity": [
                "Mutual indemnification for breaches of agreement",
                "Limit indemnity to direct damages only",
                "Exclude indemnity for gross negligence or willful misconduct",
                "Require prompt notice of claims",
                "Cap indemnity at insurance coverage limits"
            ],
            "force_majeure": [
                "Define specific force majeure events",
                "Limit force majeure duration to 90 days",
                "Include mitigation obligations during force majeure",
                "Require notice of force majeure events",
                "Add business continuity provisions"
            ],
            "dispute_resolution": [
                "Specify local jurisdiction for disputes",
                "Include mediation before arbitration",
                "Allow for emergency relief in court",
                "Add right to jury trial where applicable",
                "Include cost-sharing provisions for dispute resolution"
            ]
        }

    async def analyze_contract(self, text: str) -> Dict:
        """
        Main method to analyze contract text and return comprehensive risk assessment.
        
        Args:
            text (str): The contract text to analyze
            
        Returns:
            Dict: Comprehensive analysis results including risk scores, entities,
                  risky clauses, sections, summary, and recommendations
                  
        Example:
            >>> analyzer = ContractAnalyzer()
            >>> result = await analyzer.analyze_contract("Contract text here...")
            >>> print(result["risk_score"])
        """
        try:
            # Clean and preprocess text
            cleaned_text = self._preprocess_text(text)
            
            # Extract entities
            entities = self._extract_entities(cleaned_text)
            
            # Detect risky clauses
            risky_clauses = self._detect_risky_clauses(cleaned_text)
            
            # Classify contract sections
            sections = self._classify_sections(cleaned_text)
            
            # Calculate overall risk score
            risk_score = self._calculate_risk_score(risky_clauses)
            
            # Generate summary
            summary = self._generate_summary(risky_clauses, risk_score)
            
            return {
                "risk_score": risk_score,
                "risk_level": self._get_risk_level(risk_score),
                "entities": entities,
                "risky_clauses": risky_clauses,
                "sections": sections,
                "summary": summary,
                "recommendations": self._generate_recommendations(risky_clauses)
            }
        
        except Exception as e:
            logger.error("Analysis failed: %s", e)
            return {"error": f"Analysis failed: {str(e)}"}

    def _preprocess_text(self, text: str) -> str:
        """
        Clean and preprocess the contract text for analysis.
        
        Args:
            text (str): Raw contract text
            
        Returns:
            str: Cleaned and normalized text
        """
        # Remove extra whitespace
        text = re.sub(r'\s+', ' ', text)
        # Remove special characters but keep punctuation
        text = re.sub(r'[^\w\s.,;:!?()-]', '', text)
        return text.strip()

    @lru_cache(maxsize=128)
    def _extract_entities(self, text: str) -> Dict[str, List[str]]:
        """
        Extract named entities from the contract using spaCy NER with caching.
        
        Args:
            text (str): Contract text to analyze
            
        Returns:
            Dict[str, List[str]]: Dictionary of extracted entities by type
        """
        entities: Dict[str, List[str]] = {
            "persons": [],
            "organizations": [],
            "dates": [],
            "money": [],
            "locations": []
        }
        
        if not self.nlp:
            entities["error"] = ["NLP model not available"]
            return entities
        
        try:
            doc = self.nlp(text)
            
            for ent in doc.ents:
                if ent.label_ in ["PERSON"]:
                    entities["persons"].append(ent.text)
                elif ent.label_ in ["ORG"]:
                    entities["organizations"].append(ent.text)
                elif ent.label_ in ["DATE"]:
                    entities["dates"].append(ent.text)
                elif ent.label_ in ["MONEY"]:
                    entities["money"].append(ent.text)
                elif ent.label_ in ["GPE", "LOC"]:
                    entities["locations"].append(ent.text)
            
            # Remove duplicates
            for key in entities:
                if key != "error":
                    entities[key] = list(set(entities[key]))
            
            return entities
        except Exception as e:
            logger.error("Entity extraction failed: %s", e)
            entities["error"] = ["Entity extraction failed"]
            return entities

    def _detect_risky_clauses(self, text: str) -> List[Dict]:
        """
        Detect risky clauses in the contract using pattern matching.
        
        Args:
            text (str): Contract text to analyze
            
        Returns:
            List[Dict]: List of detected risky clauses with details
        """
        risky_clauses = []
        # Limit to first 100 sentences to prevent memory issues with very large contracts
        sentences = re.split(r'[.!?]+', text)[:100]
        
        for sentence in sentences:
            sentence = sentence.strip()
            if len(sentence) < 10:  # Skip very short sentences
                continue
                
            matched_categories = []
            matched_patterns = []
            
            for risk_type, patterns in self.risk_patterns.items():
                for pattern in patterns:
                    if re.search(pattern, sentence, re.IGNORECASE):
                        matched_categories.append(risk_type)
                        matched_patterns.append(pattern)
            
            # If we found matches, add them to risky clauses
            if matched_categories:
                primary_risk = matched_categories[0]  # Use the first matched category
                risk_level = self._assess_clause_risk(sentence, primary_risk)
                
                risky_clauses.append({
                    "clause": sentence,
                    "risk_type": primary_risk,
                    "risk_level": risk_level,
                    "pattern_matched": matched_patterns[0] if matched_patterns else "",
                    "all_matched_categories": matched_categories,
                    "suggestions": self.alternatives.get(primary_risk, [])
                })
        
        return risky_clauses

    def _classify_sections(self, text: str) -> List[Dict]:
        """
        Classify different sections of the contract based on keywords.
        
        Args:
            text (str): Contract text to analyze
            
        Returns:
            List[Dict]: List of classified sections with confidence scores
        """
        # Enhanced section detection based on common contract headings
        section_keywords = {
            "definitions": ["definition", "definitions", "meaning", "interpretation", "shall mean"],
            "obligations": ["obligation", "duty", "responsibility", "shall", "must", "will"],
            "payment": ["payment", "fee", "cost", "price", "compensation", "invoice", "billing"],
            "termination": ["termination", "terminate", "end", "expire", "expiry", "cancel"],
            "liability": ["liability", "liable", "responsible", "damages", "harm", "loss"],
            "confidentiality": ["confidential", "non-disclosure", "proprietary", "secret", "nondisclosure"],
            "intellectual_property": ["intellectual property", "copyright", "patent", "trademark", "ip", "license"],
            "indemnity": ["indemnify", "indemnification", "defend", "hold harmless", "protect"],
            "force_majeure": ["force majeure", "acts of god", "unforeseeable", "unavoidable"],
            "dispute_resolution": ["dispute", "arbitration", "mediation", "jurisdiction", "governing law"]
        }
        
        sections = []
        # Limit to first 50 paragraphs to prevent memory issues
        paragraphs = text.split('\n\n')[:50]
        
        for i, paragraph in enumerate(paragraphs):
            if len(paragraph.strip()) < 50:  # Skip very short paragraphs
                continue
                
            classified_as = "general"
            confidence = 0.0
            matched_keywords = []
            
            for section_type, keywords in section_keywords.items():
                keyword_count = sum(1 for keyword in keywords if keyword.lower() in paragraph.lower())
                section_confidence = keyword_count / len(keywords)
                
                if section_confidence > confidence:
                    confidence = section_confidence
                    classified_as = section_type
                    matched_keywords = [kw for kw in keywords if kw.lower() in paragraph.lower()]
            
            sections.append({
                "section_number": i + 1,
                "section_type": classified_as,
                "confidence": round(confidence, 2),
                "matched_keywords": matched_keywords,
                "text_preview": paragraph[:200] + "..." if len(paragraph) > 200 else paragraph
            })
        
        return sections

    def _assess_clause_risk(self, clause: str, risk_type: str) -> str:
        """
        Assess the risk level of a specific clause based on keywords.
        
        Args:
            clause (str): The clause text to assess
            risk_type (str): The category of risk
            
        Returns:
            str: Risk level (HIGH, MEDIUM, or LOW)
        """
        high_risk_indicators = [
            "unlimited", "all", "any", "perpetual", "immediate", "without notice",
            "without limitation", "full", "complete", "entire", "at will"
        ]
        medium_risk_indicators = [
            "reasonable", "material", "substantial", "significant", "major",
            "extensive", "broad", "wide"
        ]
        
        clause_lower = clause.lower()
        high_count = sum(1 for indicator in high_risk_indicators if indicator in clause_lower)
        medium_count = sum(1 for indicator in medium_risk_indicators if indicator in clause_lower)
        
        if high_count >= 2:
            return "HIGH"
        elif high_count == 1 or medium_count >= 2:
            return "MEDIUM"
        else:
            return "LOW"

    def _calculate_risk_score(self, risky_clauses: List[Dict]) -> float:
        """
        Calculate overall risk score (0-100) based on detected risky clauses.
        
        Args:
            risky_clauses (List[Dict]): List of detected risky clauses
            
        Returns:
            float: Overall risk score from 0-100
        """
        if not risky_clauses:
            return 0.0
        
        risk_weights = {"HIGH": 15, "MEDIUM": 8, "LOW": 3}
        total_risk = sum(risk_weights.get(clause.get("risk_level", "LOW"), 3) for clause in risky_clauses)
        
        # Normalize to 0-100 scale with a more nuanced approach
        # Consider both the number of clauses and their risk levels
        clause_count_factor = min(20, len(risky_clauses))  # Cap at 20 clauses
        max_possible_risk = clause_count_factor * 15  # Max weight per clause
        risk_score = min(100, (total_risk / max_possible_risk) * 100) if max_possible_risk > 0 else 0
        
        return round(risk_score, 2)

    def _get_risk_level(self, risk_score: float) -> str:
        """
        Convert risk score to risk level category.
        
        Args:
            risk_score (float): Numerical risk score from 0-100
            
        Returns:
            str: Risk level (HIGH, MEDIUM, or LOW)
        """
        if risk_score >= 75:
            return "HIGH"
        elif risk_score >= 40:
            return "MEDIUM"
        else:
            return "LOW"

    def _generate_summary(self, risky_clauses: List[Dict], risk_score: float) -> str:
        """
        Generate a summary of the contract analysis.
        
        Args:
            risky_clauses (List[Dict]): List of detected risky clauses
            risk_score (float): Overall risk score
            
        Returns:
            str: Human-readable summary of the analysis
        """
        clause_count = len(risky_clauses)
        risk_level = self._get_risk_level(risk_score)
        
        if clause_count == 0:
            return "No significant risks detected in this contract."
        
        # Count clauses by risk level
        high_risk_count = sum(1 for clause in risky_clauses if clause.get("risk_level") == "HIGH")
        medium_risk_count = sum(1 for clause in risky_clauses if clause.get("risk_level") == "MEDIUM")
        low_risk_count = sum(1 for clause in risky_clauses if clause.get("risk_level") == "LOW")
        
        # Count unique risk categories
        risk_categories = set(clause.get("risk_type") for clause in risky_clauses)
        unique_categories_count = len(risk_categories)
        
        summary = f"Risk Level: {risk_level} ({risk_score}/100). "
        summary += f"Found {clause_count} potentially risky clause(s) across {unique_categories_count} categories: "
        summary += f"{high_risk_count} high-risk, {medium_risk_count} medium-risk, {low_risk_count} low-risk. "
        summary += "Review suggested alternatives before signing."
        
        return summary

    def _generate_recommendations(self, risky_clauses: List[Dict]) -> List[str]:
        """
        Generate actionable recommendations based on detected risks.
        
        Args:
            risky_clauses (List[Dict]): List of detected risky clauses
            
        Returns:
            List[str]: List of actionable recommendations
        """
        recommendations = []
        
        if not risky_clauses:
            recommendations.append("Contract appears to have standard terms with minimal risk.")
            return recommendations
        
        # Group clauses by risk type
        risk_categories = {}
        for clause in risky_clauses:
            risk_type = clause.get("risk_type")
            if risk_type not in risk_categories:
                risk_categories[risk_type] = []
            risk_categories[risk_type].append(clause)
        
        # Generate category-specific recommendations
        for risk_type, clauses in risk_categories.items():
            high_risk_count = sum(1 for clause in clauses if clause.get("risk_level") == "HIGH")
            medium_risk_count = sum(1 for clause in clauses if clause.get("risk_level") == "MEDIUM")
            
            if high_risk_count > 0:
                if risk_type == "liability":
                    recommendations.append(f"⚠️ High-risk liability clauses detected ({high_risk_count}). Consider negotiating liability caps and exclusions.")
                elif risk_type == "termination":
                    recommendations.append(f"⚠️ High-risk termination clauses detected ({high_risk_count}). Request reasonable notice periods and cure opportunities.")
                elif risk_type == "confidentiality":
                    recommendations.append(f"⚠️ High-risk confidentiality clauses detected ({high_risk_count}). Negotiate time limits and specific definitions.")
                elif risk_type == "payment_terms":
                    recommendations.append(f"⚠️ High-risk payment terms detected ({high_risk_count}). Review payment terms and penalty clauses.")
                elif risk_type == "intellectual_property":
                    recommendations.append(f"⚠️ High-risk IP clauses detected ({high_risk_count}). Clarify ownership and licensing terms.")
                elif risk_type == "indemnity":
                    recommendations.append(f"⚠️ High-risk indemnity clauses detected ({high_risk_count}). Limit scope and add mutual provisions.")
                elif risk_type == "force_majeure":
                    recommendations.append(f"⚠️ High-risk force majeure clauses detected ({high_risk_count}). Define specific events and duration limits.")
                elif risk_type == "dispute_resolution":
                    recommendations.append(f"⚠️ High-risk dispute resolution clauses detected ({high_risk_count}). Ensure fair jurisdiction and procedures.")
                else:
                    recommendations.append(f"⚠️ High-risk {risk_type} clauses detected ({high_risk_count}). Review carefully.")
            elif medium_risk_count > 0:
                if risk_type == "liability":
                    recommendations.append(f"⚠️ Medium-risk liability clauses detected ({medium_risk_count}). Consider clarifying liability limitations.")
                elif risk_type == "termination":
                    recommendations.append(f"⚠️ Medium-risk termination clauses detected ({medium_risk_count}). Verify notice periods are reasonable.")
                elif risk_type == "confidentiality":
                    recommendations.append(f"⚠️ Medium-risk confidentiality clauses detected ({medium_risk_count}). Check time limits and exceptions.")
                elif risk_type == "payment_terms":
                    recommendations.append(f"⚠️ Medium-risk payment terms detected ({medium_risk_count}). Review for fairness and clarity.")
                elif risk_type == "intellectual_property":
                    recommendations.append(f"⚠️ Medium-risk IP clauses detected ({medium_risk_count}). Clarify ownership and usage rights.")
                elif risk_type == "indemnity":
                    recommendations.append(f"⚠️ Medium-risk indemnity clauses detected ({medium_risk_count}). Consider mutual provisions.")
                elif risk_type == "force_majeure":
                    recommendations.append(f"⚠️ Medium-risk force majeure clauses detected ({medium_risk_count}). Verify event definitions.")
                elif risk_type == "dispute_resolution":
                    recommendations.append(f"⚠️ Medium-risk dispute resolution clauses detected ({medium_risk_count}). Check for fairness.")
                else:
                    recommendations.append(f"⚠️ Medium-risk {risk_type} clauses detected ({medium_risk_count}). Review for improvements.")
        
        # Add general recommendation
        recommendations.append("📋 Consult with legal counsel before finalizing the agreement, especially for high-risk clauses.")
        
        return recommendations

    async def suggest_alternatives(self, risky_clause: str, risk_type: str) -> List[str]:
        """
        Suggest alternative clauses for risky provisions.
        
        Args:
            risky_clause (str): The risky clause text
            risk_type (str): The category of risk
            
        Returns:
            List[str]: List of alternative clause suggestions
        """
        return self.alternatives.get(risk_type, ["Consider consulting with legal counsel for alternatives."])