"""
AI-Based Legal Risk Analyzer - Text Processing Utilities
====================================================

This module provides utility functions for processing different text formats
commonly found in legal documents including PDF, DOCX, and plain text files.

Key Features:
- PDF text extraction using PyPDF2
- DOCX text extraction using python-docx
- Text cleaning and normalization
- Sentence and paragraph splitting
- Key phrase extraction for legal terms

Author: Hackmitten 2.0 Team
Version: 1.0.0
"""

import io
import re
from typing import Union
import PyPDF2
from docx import Document

class TextProcessor:
    """
    Utility class for processing different text formats commonly found in legal documents.
    
    This class provides methods to extract text from PDF and DOCX files, clean and normalize
    text content, and perform basic text analysis tasks like sentence splitting and
    key phrase extraction.
    
    Attributes:
        None
    """
    
    def __init__(self):
        """
        Initialize the TextProcessor.
        
        The constructor doesn't require any parameters and initializes an empty processor.
        """
        pass
    
    def extract_text_from_pdf(self, pdf_content: bytes) -> str:
        """
        Extract text from PDF file content.
        
        Args:
            pdf_content (bytes): Raw PDF file content as bytes
            
        Returns:
            str: Extracted text from the PDF
            
        Raises:
            Exception: If PDF extraction fails
        """
        try:
            pdf_file = io.BytesIO(pdf_content)
            pdf_reader = PyPDF2.PdfReader(pdf_file)
            
            text = ""
            for page in pdf_reader.pages:
                text += page.extract_text() + "\n"
            
            return self.clean_text(text)
        
        except Exception as e:
            raise Exception(f"Error extracting text from PDF: {str(e)}")
    
    def extract_text_from_docx(self, docx_content: bytes) -> str:
        """
        Extract text from DOCX file content.
        
        Args:
            docx_content (bytes): Raw DOCX file content as bytes
            
        Returns:
            str: Extracted text from the DOCX document
            
        Raises:
            Exception: If DOCX extraction fails
        """
        try:
            docx_file = io.BytesIO(docx_content)
            doc = Document(docx_file)
            
            text = ""
            for paragraph in doc.paragraphs:
                text += paragraph.text + "\n"
            
            return self.clean_text(text)
        
        except Exception as e:
            raise Exception(f"Error extracting text from DOCX: {str(e)}")
    
    def clean_text(self, text: str) -> str:
        """
        Clean and normalize extracted text by removing excessive whitespace and non-printable characters.
        
        Args:
            text (str): Raw text to clean
            
        Returns:
            str: Cleaned and normalized text
        """
        # Remove excessive whitespace
        text = re.sub(r'\n+', '\n', text)
        text = re.sub(r' +', ' ', text)
        
        # Remove non-printable characters except common punctuation
        text = re.sub(r'[^\x20-\x7E\n]', '', text)
        
        # Remove empty lines
        lines = [line.strip() for line in text.split('\n') if line.strip()]
        
        return '\n'.join(lines)
    
    def split_into_sentences(self, text: str) -> list:
        """
        Split text into sentences using basic punctuation-based splitting.
        
        Args:
            text (str): Text to split into sentences
            
        Returns:
            list: List of sentences
        """
        # Simple sentence splitting
        sentences = re.split(r'[.!?]+', text)
        return [sentence.strip() for sentence in sentences if sentence.strip()]
    
    def split_into_paragraphs(self, text: str) -> list:
        """
        Split text into paragraphs based on double newlines.
        
        Args:
            text (str): Text to split into paragraphs
            
        Returns:
            list: List of paragraphs
        """
        paragraphs = text.split('\n\n')
        return [paragraph.strip() for paragraph in paragraphs if paragraph.strip()]
    
    def extract_key_phrases(self, text: str) -> list:
        """
        Extract key phrases from text using simple pattern matching for common legal terms.
        
        Args:
            text (str): Text to extract key phrases from
            
        Returns:
            list: List of extracted key phrases
        """
        # Common legal phrases to extract
        legal_patterns = [
            r'shall\s+\w+',
            r'hereby\s+\w+',
            r'subject\s+to\s+\w+',
            r'in\s+consideration\s+of\s+\w+',
            r'notwithstanding\s+\w+',
            r'provided\s+that\s+\w+',
            r'except\s+as\s+\w+',
            r'including\s+but\s+not\s+limited\s+to\s+\w+'
        ]
        
        key_phrases = []
        for pattern in legal_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            key_phrases.extend(matches)
        
        return list(set(key_phrases))  # Remove duplicates
    
    def count_words(self, text: str) -> int:
        """
        Count words in text using regex word boundary detection.
        
        Args:
            text (str): Text to count words in
            
        Returns:
            int: Number of words in the text
        """
        words = re.findall(r'\b\w+\b', text)
        return len(words)
    
    def get_reading_time(self, text: str, words_per_minute: int = 200) -> float:
        """
        Estimate reading time in minutes based on word count.
        
        Args:
            text (str): Text to estimate reading time for
            words_per_minute (int): Reading speed in words per minute (default: 200)
            
        Returns:
            float: Estimated reading time in minutes
        """
        word_count = self.count_words(text)
        return round(word_count / words_per_minute, 1)