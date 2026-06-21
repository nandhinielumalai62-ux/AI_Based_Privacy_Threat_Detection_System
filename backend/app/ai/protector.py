import re
import base64
from typing import Dict, Any

def mask_email(email: str) -> str:
    """Mask email: john.doe@example.com -> j***e@example.com"""
    if "@" not in email:
        return email
    parts = email.split("@")
    name, domain = parts[0], parts[1]
    if len(name) <= 2:
        masked_name = name[0] + "*" * len(name[1:])
    else:
        masked_name = name[0] + "*" * (len(name) - 2) + name[-1]
    return f"{masked_name}@{domain}"

def mask_credit_card(cc: str) -> str:
    """Mask credit card: 4532 1234 5678 9876 -> **** **** **** 9876"""
    # Remove spacing to analyze digits
    clean = re.sub(r'\D', '', cc)
    if len(clean) < 4:
        return cc
    last_four = clean[-4:]
    # Reconstruct mask
    if len(cc) > 12:
        # Preserve structural dashes/spaces
        masked = []
        digit_count = 0
        total_digits = len(clean)
        for char in cc:
            if char.isdigit():
                if digit_count < total_digits - 4:
                    masked.append("*")
                else:
                    masked.append(char)
                digit_count += 1
            else:
                masked.append(char)
        return "".join(masked)
    return "****" * 3 + f" {last_four}"

def mask_generic(text: str, visible_suffix_len: int = 4) -> str:
    """Mask generic strings: 123456789 -> *****6789"""
    if len(text) <= visible_suffix_len:
        return "*" * len(text)
    return "*" * (len(text) - visible_suffix_len) + text[-visible_suffix_len:]

def simulate_encryption(text: str) -> str:
    """Simulate symmetric encryption by converting to Base64 with a prefix."""
    # We can run a simple XOR or Base64 representation to look like a ciphertext
    encoded_bytes = base64.b64encode(text.encode("utf-8"))
    return f"ENC_{encoded_bytes.decode('utf-8')[:24]}..."

class DataProtector:
    @staticmethod
    def protect_value(value: str, leak_type: str, action: str) -> str:
        """
        Protects a value using the specified action: mask, redact, anonymize, encrypt.
        """
        if action == "mask":
            if leak_type == "Email":
                return mask_email(value)
            elif leak_type == "Credit Card":
                return mask_credit_card(value)
            elif leak_type == "Phone Number":
                return mask_generic(value, 3)
            elif leak_type in ["US SSN", "India PAN", "India Aadhaar"]:
                return mask_generic(value, 4)
            else:
                return mask_generic(value, 2)
                
        elif action == "redact":
            return f"[{leak_type.upper()}_REDACTED]"
            
        elif action == "anonymize":
            # Generate generic anonymized token based on entity type
            clean_type = re.sub(r'\s+', '_', leak_type).upper()
            val_hash = abs(hash(value)) % 1000
            return f"ANON_{clean_type}_{val_hash}"
            
        elif action == "encrypt":
            return simulate_encryption(value)
            
        return value

    @classmethod
    def protect_document(cls, text: str, leaks: list, action: str) -> str:
        """
        Iterates over the text and replaces all original sensitive values with their protected values.
        """
        protected_text = text
        # Sort leaks by original content length in descending order to avoid nested replacement issues
        sorted_leaks = sorted(leaks, key=lambda l: len(l["original_content"]), reverse=True)
        
        # Keep track of replaced values to prevent double replacement
        replaced = set()
        for leak in sorted_leaks:
            orig = leak["original_content"]
            if orig in replaced:
                continue
            
            leak_type = leak["leak_type"]
            protected_val = cls.protect_value(orig, leak_type, action)
            
            # Escape regex characters
            escaped_orig = re.escape(orig)
            protected_text = re.sub(escaped_orig, protected_val, protected_text)
            replaced.add(orig)
            
        return protected_text
