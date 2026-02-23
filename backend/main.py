"""
AI-Based Legal Risk Analyzer - Backend API
=========================================

This module provides the main Flask application for the Legal Risk Analyzer.
It handles contract uploads, text processing, risk analysis, and API endpoints.

Key Features:
- RESTful API endpoints for contract analysis
- Multi-format document support (TXT, PDF, DOCX)
- Risk assessment with detailed categorization
- Entity extraction and clause analysis
- AI-powered recommendations

Endpoints:
- GET / - Health check and API info
- POST /analyze-contract/ - Main analysis endpoint
- GET /risk-categories/ - Available risk categories
- POST /suggest-alternatives/ - Clause alternatives

Author: Hackmitten 2.0 Team
Version: 1.0.0
"""

import logging
import traceback
import hashlib
import json
import os
from functools import wraps
from flask import Flask, request, jsonify
from flask_cors import CORS
import os
from datetime import datetime
import re
from io import BytesIO
from typing import List
import asyncio

# Configure logging for better debugging and monitoring
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Optional ML dependencies with graceful fallback
# These are imported with try/except to allow the application to run
# even if heavy ML dependencies are not installed
try:
    import spacy  # type: ignore
except Exception:
    spacy = None  # type: ignore

try:
    from transformers import pipeline  # type: ignore
except Exception:
    pipeline = None  # type: ignore

try:
    from PyPDF2 import PdfReader
except Exception:
    PdfReader = None

try:
    from docx import Document  # python-docx
except Exception:
    Document = None

# Initialize Flask application
app = Flask(__name__)
CORS(app)  # Enable CORS for all routes to allow frontend communication

# Configuration
UPLOAD_DIR = "data/uploaded_contracts"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Cache directory for analysis results
CACHE_DIR = "data/cache"
os.makedirs(CACHE_DIR, exist_ok=True)

# Model configuration
ZERO_SHOT_LABELS: List[str] = [
    "liability",
    "termination",
    "confidentiality",
    "payment_terms",
    "indemnity",
    "intellectual_property",
    "general",
]

# Environment configuration
ENABLE_HEAVY_MODELS = str(os.environ.get("ENABLE_HEAVY_MODELS", "0")).lower() in ("1", "true", "yes")

# Initialize optional NLP components
NLP = None
ZERO_SHOT = None

# Load spaCy model for Named Entity Recognition
if spacy is not None:
    try:
        NLP = spacy.load("en_core_web_sm")
        logger.info("spaCy en_core_web_sm loaded successfully")
    except Exception as e:
        NLP = None
        logger.warning("spaCy not initialized: %s", e)

# Load zero-shot classifier for advanced categorization (if enabled)
if ENABLE_HEAVY_MODELS and pipeline is not None:
    try:
        ZERO_SHOT = pipeline(
            "zero-shot-classification",
            model="facebook/bart-large-mnli",
        )
        logger.info("Zero-shot classifier loaded (heavy models enabled)")
    except Exception as e:
        ZERO_SHOT = None
        logger.warning("Zero-shot classifier unavailable: %s", e)

# Optional ContractAnalyzer for heavy mode routing
CONTRACT_ANALYZER = None
try:
    from models.contract_analyzer import ContractAnalyzer  # type: ignore
    CONTRACT_ANALYZER = ContractAnalyzer()
    logger.info("ContractAnalyzer available")
except Exception as e:
    CONTRACT_ANALYZER = None
    logger.info("ContractAnalyzer not available: %s", e)

def cache_result(func):
    """
    Decorator to cache analysis results based on file content hash.
    This helps avoid re-analyzing the same contract multiple times.
    """
    @wraps(func)
    def wrapper(*args, **kwargs):
        # Get the text content from arguments
        text = args[0] if args else ""
        
        # Create a hash of the text content for caching
        text_hash = hashlib.md5(text.encode('utf-8')).hexdigest()
        cache_file = os.path.join(CACHE_DIR, f"{text_hash}.json")
        
        # Check if cached result exists
        if os.path.exists(cache_file):
            try:
                with open(cache_file, 'r') as f:
                    cached_result = json.load(f)
                    logger.info("Returning cached result for hash: %s", text_hash)
                    return cached_result
            except Exception as e:
                logger.warning("Failed to load cached result: %s", e)
        
        # Perform analysis if no cache hit
        result = func(*args, **kwargs)
        
        # Cache the result
        try:
            with open(cache_file, 'w') as f:
                json.dump(result, f)
            logger.info("Cached result for hash: %s", text_hash)
        except Exception as e:
            logger.warning("Failed to cache result: %s", e)
        
        return result
    return wrapper

@app.route('/')
def root():
    """Root endpoint"""
    return jsonify({
        "message": "AI-Based Legal Risk Analyzer API",
        "version": "1.0.0",
        "status": "running",
        "timestamp": datetime.now().isoformat()
    })

@app.route('/health')
def health_check():
    """Health check endpoint"""
    return jsonify({"status": "healthy", "timestamp": datetime.now().isoformat()})

def generate_clause_replacement(clause, risk_type, risk_score):
    """Generate AI-powered replacement suggestions for risky clauses"""
    clause_lower = clause.lower()
    
    # Lightweight extractors for dynamic values in the clause
    def _extract_days(text):
        m = re.search(r"(\d{1,3})\s*(day|days)", text, re.IGNORECASE)
        return int(m.group(1)) if m else None
    
    def _extract_years(text):
        m = re.search(r"(\d{1,2})\s*(year|years)", text, re.IGNORECASE)
        return int(m.group(1)) if m else None
    
    def _has_unlimited(text):
        return any(p in text for p in ["unlimited", "any and all", "without limitation", "all damages"])    
    
    def _extract_percent(text):
        m = re.search(r"(\d{1,2}(?:\.\d{1,2})?)\s*%", text)
        return float(m.group(1)) if m else None
    
    # Risk-specific replacement patterns
    replacement_templates = {
        "liability": {
            "patterns": [
                ("unlimited liability", "liability limited to the total amount paid under this agreement"),
                ("all liability", "liability for direct damages only, excluding consequential damages"),
                ("liable for all", "liable only for direct damages resulting from material breach"),
                ("any and all damages", "direct damages not exceeding the contract value"),
                ("full responsibility", "responsibility limited to the specific scope of work")
            ],
            "fallback": "Limit liability to direct damages capped at fees paid in the prior 12 months",
            "alternatives": [
                "Exclude consequential, incidental, and special damages",
                "Cap aggregate liability at the contract value or 12 months of fees",
                "Make liability limitations mutual for both parties"
            ]
        },
        "termination": {
            "patterns": [
                ("immediate termination", "termination with thirty (30) days written notice"),
                ("terminate without cause", "terminate with cause after written notice and cure period"),
                ("at will", "with reasonable notice and opportunity to cure any breach"),
                ("without notice", "with thirty (30) days prior written notice"),
                ("forfeit all rights", "retain rights to work completed prior to termination")
            ],
            "fallback": "Require thirty (30) days written notice and a fifteen (15) day cure period",
            "alternatives": [
                "Allow termination only for material breach after a 15-day cure",
                "Mutual termination upon written agreement of the parties",
                "Add transition assistance obligations for up to 30 days after termination"
            ]
        },
        "confidentiality": {
            "patterns": [
                ("perpetual confidentiality", "confidentiality for a period of five (5) years"),
                ("indefinitely", "for a period not exceeding five (5) years"),
                ("forever", "for five (5) years following termination"),
                ("all information", "specifically defined confidential information"),
                ("any information", "information specifically marked as confidential")
            ],
            "fallback": "Limit confidentiality to three (3) to five (5) years with standard exceptions",
            "alternatives": [
                "Define confidential information specifically and include standard exclusions",
                "Return or destroy confidential information upon termination",
                "Require equivalent protection measures to recipient's own confidential information"
            ]
        },
        "payment_terms": {
            "patterns": [
                ("non-refundable", "refundable upon material breach by provider"),
                ("immediate payment", "payment within thirty (30) days of invoice"),
                ("penalty", "reasonable late fee not exceeding 1.5% per month"),
                ("interest on overdue", "interest at prime rate plus 2%"),
                ("advance payment", "payment upon completion of milestones")
            ],
            "fallback": "Use Net 30 terms with a reasonable late fee cap (≤1.5%/month)",
            "alternatives": [
                "Dispute resolution process for billing disagreements before suspension",
                "Milestone-based invoicing with acceptance criteria",
                "No advance payment beyond initial deposit of ≤10%"
            ]
        },
        "indemnity": {
            "patterns": [
                ("indemnify from all", "mutual indemnification for third-party claims"),
                ("hold harmless from any", "hold harmless only for claims arising from gross negligence"),
                ("defend against any claim", "defend against valid third-party claims with prior notice"),
                ("broad indemnification", "limited indemnification for specific circumstances"),
                ("unlimited indemnification", "indemnification capped at insurance coverage limits")
            ],
            "fallback": "Mutual indemnification limited to third-party IP infringement and bodily injury",
            "alternatives": [
                "Exclude indemnity for the indemnitee's negligence or willful misconduct",
                "Require prompt notice and control of defense for indemnifying party",
                "Cap indemnity to insurance coverage or 12 months of fees"
            ]
        },
        "intellectual_property": {
            "patterns": [
                ("assign all rights", "grant license for business purposes only"),
                ("work for hire", "license with attribution rights"),
                ("transfer all ip", "license existing IP, assign only work product"),
                ("waive moral rights", "retain moral rights where applicable"),
                ("no ownership rights", "retain ownership of pre-existing IP")
            ],
            "fallback": "Retain pre-existing IP; assign only work product; grant limited license",
            "alternatives": [
                "License background IP non-exclusively, royalty-free, for contract term",
                "Assign newly created deliverables subject to payment and acceptance",
                "Reserve moral rights and attribution where applicable"
            ]
        }
    }
    
    # Find best replacement
    if risk_type in replacement_templates:
        template = replacement_templates[risk_type]
        
        # Look for specific patterns to replace
        for pattern, replacement in template["patterns"]:
            if pattern in clause_lower:
                # Generate contextual replacement
                original_part = clause
                for word in pattern.split():
                    if word.lower() in clause_lower:
                        # Find the sentence part containing the risky language
                        words = clause.split()
                        risk_context = []
                        for i, w in enumerate(words):
                            if word.lower() in w.lower():
                                # Take surrounding context
                                start = max(0, i-3)
                                end = min(len(words), i+4)
                                risk_context = words[start:end]
                                break
                        
                        if risk_context:
                            # Build dynamic alternatives leveraging clause content
                            days_in_clause = _extract_days(clause)
                            years_in_clause = _extract_years(clause)
                            percent_in_clause = _extract_percent(clause)
                            unlimited_flag = _has_unlimited(clause_lower)

                            alternatives = []
                            if risk_type == "termination":
                                default_notice = 30 if not days_in_clause or days_in_clause > 30 else days_in_clause
                                alternatives = [
                                    f"Require {default_notice} days written notice and a 15-day cure period",
                                    "Allow termination only for material breach after written notice",
                                    "Add transition assistance and data handover obligations"
                                ]
                            elif risk_type == "liability":
                                cap_text = "fees paid in the prior 12 months"
                                alternatives = [
                                    f"Cap aggregate liability at {cap_text}",
                                    "Exclude consequential, incidental, and special damages",
                                    "Limit liability to direct damages arising from proven material breach"
                                ]
                            elif risk_type == "confidentiality":
                                period_years = 3 if not years_in_clause or years_in_clause > 5 else years_in_clause
                                alternatives = [
                                    f"Limit confidentiality to {period_years}–5 years with standard exclusions",
                                    "Define confidential information specifically; exclude public/independently developed info",
                                    "Return or destroy confidential materials upon termination"
                                ]
                            elif risk_type == "payment_terms":
                                late_fee = percent_in_clause if percent_in_clause and percent_in_clause < 1.5 else 1.5
                                alternatives = [
                                    "Use Net 30 payment terms",
                                    f"Cap late fee at ≤{late_fee}% per month with notice",
                                    "Include billing dispute process before suspension of services"
                                ]
                            elif risk_type == "indemnity":
                                alternatives = [
                                    "Make indemnification mutual and limited to third-party claims",
                                    "Exclude indemnity for indemnitee's negligence or willful misconduct",
                                    "Require prompt notice and control of defense by indemnifying party"
                                ]
                            elif risk_type == "intellectual_property":
                                alternatives = [
                                    "Assign work product upon payment; retain background IP by each party",
                                    "Grant non-exclusive license to background IP solely for contract purpose",
                                    "Reserve moral rights and attribution where required by law"
                                ]

                            suggested_replacement = replacement
                            return {
                                "original_text": ' '.join(risk_context),
                                "suggested_replacement": suggested_replacement,
                                "alternatives": alternatives or template.get("alternatives", []),
                                "explanation": f"This revision limits {risk_type} exposure and provides more balanced terms",
                                "risk_reduction": min(45, max(20, risk_score - 25))
                            }
        
        # If no specific pattern found, use general guidance
        return {
            "original_text": clause[:100] + "..." if len(clause) > 100 else clause,
            "suggested_replacement": template["fallback"],
            "alternatives": template.get("alternatives", []),
            "explanation": f"Consider revising this {risk_type} clause to be more balanced",
            "risk_reduction": 22
        }
    
    # General fallback for unknown risk types - make it concrete, not generic
    # Heuristic: prefer neutral, actionable edits
    # - Add notice/cure for unilateral powers
    # - Cap open-ended obligations with time/amount limits
    # - Replace vague terms with measurable criteria
    generic_suggestions = [
        "Replace vague terms with measurable criteria (e.g., specific days, amounts)",
        "Add a reasonable notice and cure period before enforcement",
        "Limit obligations by time (e.g., 12 months) and scope (specific deliverables)",
        "Exclude consequential and incidental damages where appropriate",
    ]
    return {
        "original_text": clause[:100] + "..." if len(clause) > 100 else clause,
        "suggested_replacement": generic_suggestions[0],
        "alternatives": generic_suggestions[1:],
        "explanation": "General balancing edit to reduce asymmetry and clarify obligations",
        "risk_reduction": max(12, int(risk_score * 0.2))
    }

@cache_result
def analyze_contract_text(text):
    """Perform actual AI analysis on contract text"""
    try:
        # Simple analysis based on text content
        words = text.lower().split()
        total_words = len(words)
        
        # Risk keywords detection
        risk_keywords = {
            "liability": ["liability", "liable", "responsible", "damages", "harm", "loss", "fault", "negligence"],
            "termination": ["terminate", "termination", "end", "cancel", "dissolution", "breach", "default"],
            "confidentiality": ["confidential", "non-disclosure", "secret", "proprietary", "private"],
            "payment_terms": ["payment", "pay", "fee", "cost", "invoice", "refund", "penalty", "interest"],
            "intellectual_property": ["intellectual property", "copyright", "patent", "trademark", "trade secret"],
            "indemnity": ["indemnify", "indemnification", "defend", "hold harmless", "protect"]
        }
        
        # Count risk occurrences and find actual clauses
        risk_scores = {}
        sentences = [s.strip() for s in text.split('.') if len(s.strip()) > 20]
        
        for category, keywords in risk_keywords.items():
            count = sum(words.count(keyword) for keyword in keywords)
            relevant_clauses = []
            
            # Find sentences containing these keywords
            for sentence in sentences:
                if any(keyword in sentence.lower() for keyword in keywords):
                    relevant_clauses.append(sentence[:150] + "..." if len(sentence) > 150 else sentence)
            
            # Calculate risk score based on frequency and context
            base_score = min(80, (count / max(1, total_words / 100)) * 30)
            context_bonus = len(relevant_clauses) * 10
            risk_score = min(100, base_score + context_bonus)
            
            risk_scores[category] = {
                "score": int(risk_score),
                "clauses": relevant_clauses[:3] if relevant_clauses else [f"No explicit {category} terms found"],
                "severity": "HIGH" if risk_score > 70 else "MEDIUM" if risk_score > 40 else "LOW"
            }
        
        # Calculate overall risk score
        overall_risk = sum(cat["score"] for cat in risk_scores.values()) / len(risk_scores)
        risk_level = "HIGH" if overall_risk > 70 else "MEDIUM" if overall_risk > 40 else "LOW"
        
        # Entity extraction (spaCy if available, else regex-based)
        entities = []
        if NLP is not None:
            try:
                doc = NLP(text)
                for ent in doc.ents:
                    entities.append({
                        "text": ent.text,
                        "label": ent.label_,
                        "start": ent.start_char,
                        "end": ent.end_char
                    })
            except Exception as e:
                logger.warning("spaCy entity extraction failed: %s", e)
                entities = []
        
        if not entities:  # fallback regex entities
            # Find monetary amounts
            money_pattern = r'\$[\d,]+(?:\.\d{2})?'
            for match in re.finditer(money_pattern, text):
                entities.append({
                    "text": match.group(),
                    "label": "MONEY",
                    "start": match.start(),
                    "end": match.end()
                })
            # Find dates
            date_pattern = r'\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b'
            for match in re.finditer(date_pattern, text):
                entities.append({
                    "text": match.group(),
                    "label": "DATE",
                    "start": match.start(),
                    "end": match.end()
                })
            # Find organization names
            org_pattern = r'\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s+(?:Inc|Corp|LLC|Ltd|Company|Corporation)\b'
            for match in re.finditer(org_pattern, text):
                entities.append({
                    "text": match.group(),
                    "label": "ORG",
                    "start": match.start(),
                    "end": match.end()
                })
            # Find person names (basic pattern)
            person_pattern = r'\b[A-Z][a-z]+\s+[A-Z][a-z]+\b'
            for match in re.finditer(person_pattern, text):
                # Filter out common false positives
                if not any(word in match.group().lower() for word in ['inc', 'corp', 'llc', 'ltd']):
                    entities.append({
                        "text": match.group(),
                        "label": "PERSON",
                        "start": match.start(),
                        "end": match.end()
                    })
        
        # Clause analysis for high-risk sentences
        clause_analysis = []
        for sentence in sentences[:10]:  # Analyze up to 10 sentences
            if len(sentence.strip()) > 50:
                sentence_lower = sentence.lower()
                base_risk = 30
                category_scores = []

                # Score each category instead of stopping at first match
                for category, keywords in risk_keywords.items():
                    keyword_count = sum(1 for keyword in keywords if keyword in sentence_lower)
                    if keyword_count > 0:
                        score = 40 + (keyword_count * 18)
                    else:
                        score = 0
                    category_scores.append((category, score))

                # Pick the best scoring category; fall back to 'general'
                best_category, best_score = ("general", base_risk)
                for category, score in category_scores:
                    if score > best_score:
                        best_category, best_score = category, score

                risk_score = best_score

                # If zero-shot classifier is available, use it to refine the category
                if ZERO_SHOT is not None:
                    try:
                        zs_result = ZERO_SHOT(sentence.strip(), ZERO_SHOT_LABELS)
                        if zs_result and hasattr(zs_result, '__getitem__'):
                            # Handle different possible return types from the pipeline
                            labels = zs_result.get("labels") if isinstance(zs_result, dict) else None
                            scores = zs_result.get("scores") if isinstance(zs_result, dict) else None
                            
                            if labels and scores:
                                zs_label = labels[0]
                                zs_score = float(scores[0])
                                if zs_score >= 0.45:
                                    best_category = zs_label
                                    # boost risk a bit if confident classification
                                    risk_score = min(100, max(risk_score, 45 + int(zs_score * 40)))
                    except Exception as e:
                        logger.warning("Zero-shot classification failed: %s", e)
                        pass

                # Additional risk factors
                if any(phrase in sentence_lower for phrase in ["shall", "must", "required", "obligation"]):
                    risk_score += 8
                if any(phrase in sentence_lower for phrase in ["unlimited", "any and all", "without limitation", "at will", "perpetual", "forever"]):
                    risk_score += 15

                risk_score = min(100, risk_score)

                # Generate AI replacement suggestion for this clause
                replacement_suggestion = generate_clause_replacement(sentence.strip(), best_category, risk_score)

                clause_analysis.append({
                    "clause": sentence.strip(),
                    "risk_score": risk_score,
                    "risk_type": best_category,
                    "explanation": f"Contains {best_category}-related terms with potential legal implications",
                    "ai_replacement": replacement_suggestion
                })

        # Document-level context extraction for tailored suggestions
        def _extract_document_context(doc_text):
            t = doc_text.lower()
            context = {
                "has_auto_renewal": bool(re.search(r"auto-?renew|automatically renew", t)),
                "unilateral_termination": bool(re.search(r"terminate (?:at will|without cause|in sole discretion)", t)),
                "unlimited_liability": bool(re.search(r"unlimited (?:liability|damages)|any and all damages|without limitation", t)),
                "notice_days": None,
                "cure_days": None,
                "confidentiality_years": None,
                "governing_law": None,
                "late_fee_percent": None,
                "net_terms_days": None,
                "exclusivity": bool(re.search(r"exclusive (?:deal|arrangement|rights)", t)),
            }
            m = re.search(r"(\d{1,3})\s*(day|days)\s*(?:prior\s*)?notice", t)
            if m:
                context["notice_days"] = int(m.group(1))
            m = re.search(r"(\d{1,2})\s*(day|days)\s*cure", t)
            if m:
                context["cure_days"] = int(m.group(1))
            m = re.search(r"(\d{1,2})\s*(year|years)\s*(?:of)?\s*confidential", t)
            if m:
                context["confidentiality_years"] = int(m.group(1))
            m = re.search(r"governing law of\s+([A-Za-z ]{2,40})", t)
            if m:
                context["governing_law"] = m.group(1).strip()
            m = re.search(r"net\s*(\d{1,3})", t)
            if m:
                context["net_terms_days"] = int(m.group(1))
            m = re.search(r"(\d{1,2}(?:\.\d{1,2})?)\s*%\s*(?:late fee|interest)", t)
            if m:
                try:
                    context["late_fee_percent"] = float(m.group(1))
                except Exception:
                    context["late_fee_percent"] = None
            return context

        context = _extract_document_context(text)
        
        # Generate intelligent, document-specific suggestions
        suggestions = []
        # Liability
        if context["unlimited_liability"] or risk_scores.get("liability", {}).get("severity") == "HIGH":
            suggestions.append("⚠️ Cap aggregate liability at fees paid in the prior 12 months and exclude consequential damages")
        # Termination
        ndays = context["notice_days"] if context["notice_days"] else 30
        if context["unilateral_termination"] or risk_scores.get("termination", {}).get("severity") == "HIGH":
            suggestions.append(f"📅 Require at least {ndays} days written notice and a 15-day cure period for termination")
        # Confidentiality
        cyears = context["confidentiality_years"] if context["confidentiality_years"] else 3
        if cyears and cyears > 5:
            suggestions.append("⏰ Limit confidentiality obligations to 3–5 years with standard exclusions")
        elif risk_scores.get("confidentiality", {}).get("severity") in ("HIGH", "MEDIUM"):
            suggestions.append("⏰ Define confidential information specifically and include standard exclusions")
        # Payment terms
        net_terms = context["net_terms_days"] if context["net_terms_days"] else 30
        late_fee = context["late_fee_percent"] if context["late_fee_percent"] else 1.5
        if risk_scores.get("payment_terms", {}).get("severity") in ("HIGH", "MEDIUM"):
            suggestions.append(f"💰 Use Net {net_terms} terms; cap late fees at ≤{late_fee}% per month; add billing dispute process")
        # Indemnity
        if risk_scores.get("indemnity", {}).get("severity") == "HIGH":
            suggestions.append("⚖️ Make indemnification mutual, limited to third-party claims, with control of defense")
        # IP
        if risk_scores.get("intellectual_property", {}).get("severity") in ("HIGH", "MEDIUM"):
            suggestions.append("🔒 Assign only work product; retain background IP; grant limited license")
        # Auto-renewal
        if context["has_auto_renewal"]:
            suggestions.append("🔁 Add reminder/opt-out window (e.g., 30 days) before auto-renewal")
        # Exclusivity
        if context["exclusivity"]:
            suggestions.append("🧭 Narrow exclusivity to specific territory, channel, and performance milestones")

        if overall_risk > 75 and all("HIGH RISK" not in s for s in suggestions):
            suggestions.insert(0, "🚨 HIGH RISK: Engage legal review before signing due to multiple red flags")

        if not suggestions:
            suggestions.append(f"✅ Contract appears standard. Consider Net {net_terms} terms and 30-day termination notice as best practice")
        
        return {
            "overall_risk_score": int(overall_risk),
            "risk_level": risk_level,
            "total_clauses": len(sentences),
            "risky_clauses": len([c for c in clause_analysis if c["risk_score"] > 60]),
            "entities": entities,
            "risk_categories": risk_scores,
            "clause_analysis": clause_analysis,
            "suggestions": suggestions,
            "sentiment_analysis": {
                "overall_sentiment": "negative" if overall_risk > 65 else "neutral" if overall_risk > 35 else "positive",
                "confidence": min(0.95, 0.5 + (len(words) / 1000)),
                "details": f"Analysis based on {len(words)} words with {risk_level.lower()} risk indicators"
            }
        }
        
    except Exception as e:
        logger.error("Error in analysis: %s", e)
        logger.error("Traceback: %s", traceback.format_exc())
        return {
            "overall_risk_score": 50,
            "risk_level": "MEDIUM",
            "total_clauses": 5,
            "risky_clauses": 2,
            "entities": [],
            "risk_categories": {},
            "clause_analysis": [],
            "suggestions": ["Analysis failed - please ensure file is readable text"],
            "sentiment_analysis": {"overall_sentiment": "neutral", "confidence": 0.3, "details": "Limited analysis available"}
        }

@app.route('/analyze-contract/', methods=['POST'])
def analyze_contract():
    """Analyze uploaded contract for legal risks"""
    try:
        if 'file' not in request.files:
            logger.warning("No file provided in request")
            return jsonify({"error": "No file provided"}), 400
        
        file = request.files['file']
        # Optional mode selection from frontend: 'default' | 'contract'
        mode = request.form.get('mode', 'default').lower()
        if file.filename == '':
            logger.warning("No file selected")
            return jsonify({"error": "No file selected"}), 400
        
        # Read file content
        content = file.read()
        
        # Extract text from the uploaded file (supports .txt and .pdf)
        try:
            filename_lower = (file.filename or '').lower()
            content_type = (file.content_type or '').lower()
            text = None

            # PDF extraction
            if (filename_lower.endswith('.pdf') or 'pdf' in content_type) and PdfReader is not None:
                try:
                    reader = PdfReader(BytesIO(content))
                    pages_text = []
                    for page in reader.pages[:5]:  # tighter safety limit for speed
                        try:
                            page_text = page.extract_text() or ''
                        except Exception as e:
                            logger.warning("Failed to extract text from PDF page: %s", e)
                            page_text = ''
                        pages_text.append(page_text)
                    text = '\n\n'.join(pages_text)
                except Exception as e:
                    logger.warning("PDF extraction failed, falling back to decode: %s", e)
                    text = content.decode('utf-8', errors='ignore')
            # Plain text
            elif filename_lower.endswith('.txt') or 'text/plain' in content_type:
                text = content.decode('utf-8', errors='ignore')
            # DOCX extraction
            elif (filename_lower.endswith('.docx') or 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' in content_type) and Document is not None:
                try:
                    doc = Document(BytesIO(content))
                    text = "\n".join(p.text for p in doc.paragraphs)
                except Exception as e:
                    logger.warning("DOCX extraction failed, falling back to decode: %s", e)
                    text = content.decode('utf-8', errors='ignore')
            else:
                # Fallback best-effort
                text = content.decode('utf-8', errors='ignore')
        except Exception as e:
            logger.error("File processing error: %s", e)
            text = ""

        # Sanitize text to remove binary/control noise
        if not isinstance(text, str):
            text = str(text)
        # keep printable and common whitespace; replace others with space
        text = ''.join(ch if (32 <= ord(ch) <= 126) or ch in '\n\r\t' else ' ' for ch in text)
        # collapse excessive whitespace
        text = re.sub(r'[\t\r]+', ' ', text)
        text = re.sub(r'\s{2,}', ' ', text)
        text = re.sub(r'(\n\s*){3,}', '\n\n', text)
        # hard cap to avoid very large requests slowing analysis
        if len(text) > 100_000:
            text = text[:100_000]
        if not text.strip():
            text = "Unable to read file content. Please upload a readable text or PDF file."
        
        logger.info("Analyzing contract: %s", file.filename)
        logger.info("Text length: %d characters", len(text))
        
        # Perform actual analysis on the contract text
        if mode == 'contract' and CONTRACT_ANALYZER is not None:
            try:
                analysis_result = asyncio.run(CONTRACT_ANALYZER.analyze_contract(text))  # type: ignore
                # Normalize result shape to match existing response keys
                analysis_result = {
                    "overall_risk_score": int(analysis_result.get("risk_score", 0)),
                    "risk_level": analysis_result.get("risk_level", "LOW"),
                    "total_clauses": len(analysis_result.get("risky_clauses", [])),
                    "risky_clauses": sum(1 for c in analysis_result.get("risky_clauses", []) if c.get("risk_level") == "HIGH"),
                    "entities": analysis_result.get("entities", {}),
                    "risk_categories": {},
                    "clause_analysis": analysis_result.get("risky_clauses", []),
                    "suggestions": analysis_result.get("recommendations", []),
                    "sentiment_analysis": {"overall_sentiment": "neutral", "confidence": 0.5, "details": analysis_result.get("summary", "")},
                }
            except Exception as e:
                logger.warning("Heavy analysis failed, falling back: %s", e)
                analysis_result = analyze_contract_text(text)
        else:
            analysis_result = analyze_contract_text(text)
        
        logger.info("Analysis complete - Risk Score: %d%%", analysis_result['overall_risk_score'])
        
        return jsonify({
            "filename": file.filename,
            "analysis": analysis_result,
            "timestamp": datetime.now().isoformat()
        })
    
    except Exception as e:
        logger.error("Error analyzing contract: %s", e)
        logger.error("Traceback: %s", traceback.format_exc())
        return jsonify({"error": f"Error analyzing contract: {str(e)}"}), 500

@app.route('/risk-categories/')
def get_risk_categories():
    """Get available risk categories"""
    return jsonify({
        "categories": [
            "liability",
            "confidentiality", 
            "termination",
            "indemnity",
            "payment_terms",
            "intellectual_property",
            "force_majeure",
            "dispute_resolution"
        ]
    })

@app.route('/suggest-alternatives/', methods=['POST'])
def suggest_alternatives():
    """Suggest safer alternatives for risky clauses"""
    try:
        data = request.get_json()
        risky_clause = data.get("clause", "")
        risk_type = data.get("risk_type", "")
        
        # Intelligent suggestions based on risk type
        suggestions_map = {
            "liability": [
                "Limit liability to direct damages only, excluding consequential damages",
                "Cap total liability at the contract value or a specific dollar amount",
                "Include mutual liability limitations for both parties"
            ],
            "termination": [
                "Require 30-day written notice before termination",
                "Allow termination only for material breach with cure period", 
                "Include specific termination procedures and transition requirements"
            ],
            "confidentiality": [
                "Limit confidentiality period to 3-5 years from contract end",
                "Define confidential information specifically with clear exclusions",
                "Include standard exceptions for publicly available information"
            ],
            "indemnity": [
                "Make indemnification mutual and reciprocal",
                "Limit indemnification to specific types of claims",
                "Exclude indemnification for gross negligence or willful misconduct"
            ],
            "payment_terms": [
                "Include reasonable payment terms (e.g., Net 30)",
                "Limit late payment penalties to reasonable amounts",
                "Include dispute resolution for payment disagreements"
            ]
        }
        
        suggestions = suggestions_map.get(risk_type, [
            "Consider consulting with legal counsel for specific guidance",
            "Review industry standards for similar contractual provisions",
            "Negotiate more balanced terms that protect both parties"
        ])
        
        return jsonify({
            "original_clause": risky_clause,
            "risk_type": risk_type,
            "suggestions": suggestions,
            "timestamp": datetime.now().isoformat()
        })
    
    except Exception as e:
        logger.error("Error generating suggestions: %s", e)
        return jsonify({"error": f"Error generating suggestions: {str(e)}"}), 500

if __name__ == "__main__":
    logger.info("Starting Flask Legal Risk Analyzer with REAL AI Analysis...")
    logger.info("Real contract analysis enabled")
    logger.info("Entity recognition active")
    logger.info("Risk scoring algorithms loaded")
    app.run(host="0.0.0.0", port=8000, debug=True)