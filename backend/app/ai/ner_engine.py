import re
import spacy
from typing import List, Dict, Any

# Compile regexes for performance
REGEX_PATTERNS = {
    "Email": re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'),
    "Phone Number": re.compile(r'\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b'),
    "Credit Card": re.compile(r'\b(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|6(?:011|5[0-9][0-9])[0-9]{12}|3[47][0-9]{13}|3(?:0[0-5]|[68][0-9])[0-9]{11}|(?:2131|1800|35\d{3})\d{11})\b'),
    "US SSN": re.compile(r'\b\d{3}-\d{2}-\d{4}\b'),
    "India PAN": re.compile(r'\b[A-Z]{5}[0-9]{4}[A-Z]\b'),
    "India Aadhaar": re.compile(r'\b\d{4}\s\d{4}\s\d{4}\b|\b\d{12}\b'),
    "IP Address": re.compile(r'\b(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\b'),
    "API Key / Secret": re.compile(r'(?i)\b(password|passwd|secret|api_key|apikey|private_key|secret_key)\s*[:=]\s*[\'"]?([a-zA-Z0-9_\-\+\/=]{8,})[\'"]?\b'),
    "IBAN/Bank Account": re.compile(r'\b[A-Z]{2}\d{2}[A-Z0-9]{11,30}\b|\b\d{9,18}\b'),
}

# Key phrases for confidential text classification
CONFIDENTIAL_KEYWORDS = [
    "confidential", "proprietary", "internal only", "do not distribute",
    "trade secret", "nda", "restricted access", "privileged communication",
    "financial forecast", "acquisition target", "private key", "access credentials"
]

def luhn_checksum(card_number: str) -> bool:
    """Validate credit card number using Luhn algorithm."""
    digits = [int(d) for d in re.sub(r'\D', '', card_number)]
    if not digits:
        return False
    odd_digits = digits[-1::-2]
    even_digits = digits[-2::-2]
    checksum = sum(odd_digits)
    for d in even_digits:
        checksum += sum(divmod(d * 2, 10))
    return checksum % 10 == 0

class SensitiveDataDetector:
    def __init__(self):
        # Attempt to load spaCy model
        try:
            self.nlp = spacy.load("en_core_web_sm")
            self.spacy_enabled = True
        except Exception:
            # spaCy model not installed, we will use a fallback rule-based approach for names/locations
            self.nlp = None
            self.spacy_enabled = False
            print("[WARN] spaCy 'en_core_web_sm' model not loaded. Using fallback rule-based entity detection.")

    def scan_text(self, text: str) -> List[Dict[str, Any]]:
        """
        Scans text and returns a list of detected sensitive data items.
        Each item has: type, risk_level, location (char offset or context), confidence, content, explanation
        """
        leaks = []
        lines = text.split('\n')

        # 1. Regex scanning (high confidence)
        for leak_type, pattern in REGEX_PATTERNS.items():
            for match in pattern.finditer(text):
                value = match.group(0)
                start_char, end_char = match.span()
                
                # Special validation for credit cards
                if leak_type == "Credit Card" and not luhn_checksum(value):
                    continue

                # Find line number and character offset in line
                line_no = text[:start_char].count('\n') + 1
                context = lines[line_no - 1].strip() if line_no <= len(lines) else ""
                
                # Determine risk level
                if leak_type in ["Credit Card", "US SSN", "India PAN", "API Key / Secret"]:
                    risk_level = "Critical"
                    confidence = 0.98
                    explanation = f"Exposed credentials or high-value national/financial identifier '{leak_type}'."
                elif leak_type in ["Email", "Phone Number", "IP Address", "India Aadhaar", "IBAN/Bank Account"]:
                    risk_level = "Medium"
                    confidence = 0.95
                    explanation = f"Exposed communication identifier or routing address '{leak_type}'."
                else:
                    risk_level = "Low"
                    confidence = 0.90
                    explanation = f"Detected pattern matching '{leak_type}'."

                leaks.append({
                    "leak_type": leak_type,
                    "risk_level": risk_level,
                    "location": f"Line {line_no}: ... {context[:40]} ...",
                    "confidence": confidence,
                    "original_content": value,
                    "explanation": explanation
                })

        # 2. NLP Named Entity Recognition (spaCy) for Names, Locations, Orgs
        if self.spacy_enabled and self.nlp:
            doc = self.nlp(text)
            for ent in doc.ents:
                # We care about PERSON, GPE (locations), ORG (organizations)
                if ent.label_ in ["PERSON", "GPE", "ORG"]:
                    value = ent.text
                    
                    # Avoid adding duplicates if regex already matched it
                    if any(l["original_content"] == value for l in leaks):
                        continue

                    # Filter out short or non-name noise
                    if len(value) < 3 or not any(c.isalpha() for c in value):
                        continue

                    # Assign labels
                    leak_type = {
                        "PERSON": "Person Name",
                        "GPE": "Address/Location",
                        "ORG": "Organization Name"
                    }[ent.label_]

                    risk_level = "Low" if ent.label_ in ["GPE", "ORG"] else "Medium"
                    explanation = f"Detected sensitive identifier type '{leak_type}' using spaCy NLP Named Entity Recognition."
                    
                    # Estimate line location
                    start_char = ent.start_char
                    line_no = text[:start_char].count('\n') + 1
                    context = lines[line_no - 1].strip() if line_no <= len(lines) else ""

                    leaks.append({
                        "leak_type": leak_type,
                        "risk_level": risk_level,
                        "location": f"Line {line_no}: ... {context[:40]} ...",
                        "confidence": 0.85,
                        "original_content": value,
                        "explanation": explanation
                    })
        else:
            # Fallback Rule-based Names/Keywords
            # Look for Title Case double-words as names, and locations/keywords
            for key in CONFIDENTIAL_KEYWORDS:
                for match in re.finditer(rf'(?i)\b{re.escape(key)}\b', text):
                    value = match.group(0)
                    start_char = match.start()
                    line_no = text[:start_char].count('\n') + 1
                    context = lines[line_no - 1].strip() if line_no <= len(lines) else ""
                    
                    leaks.append({
                        "leak_type": "Confidential Keyword",
                        "risk_level": "High",
                        "location": f"Line {line_no}: ... {context[:40]} ...",
                        "confidence": 0.90,
                        "original_content": value,
                        "explanation": f"Exposed confidential keyword '{value}' matching security watchlists."
                    })

        return leaks
