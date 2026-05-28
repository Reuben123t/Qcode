"""
=============================================================================
 AEGIS SHIELD: SECURE CRYPTOGRAPHIC DECODER
 Architecture: AES-256-GCM, PBKDF2 SHA-256 Key Derivation, Cyber-DNA Codons
=============================================================================
"""

import os
import sys
import hashlib

# Standard cryptographic library checks
try:
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
except ImportError:
    print("\n" + "="*70)
    print("[!] MISSING REQUIRED CRYPTOGRAPHY LIBRARY")
    print("Please install it using your terminal:")
    print("    pip install cryptography")
    print("="*70 + "\n")
    sys.exit(1)

DNA_BASES = ['A', 'C', 'G', 'T']

# ==========================================
# TERMINAL UI & LOGGING
# ==========================================
class TerminalUI:
    @staticmethod
    def log(message: str, level: str = "INFO"):
        colors = {"INFO": "\033[94m", "SUCCESS": "\033[92m", "WARN": "\033[93m", "ERR": "\033[91m"}
        reset = "\033[0m"
        color = colors.get(level, reset)
        print(f"{color}[{level}] {message}{reset}")

# ==========================================
# REPRESENTATION CONVERTER
# ==========================================
def dna_to_bytes(dna_str: str) -> bytes:
    """Parses beautiful Cyber-DNA nucleotides back into standard raw bytes."""
    clean_dna = dna_str.replace("-", "").replace(" ", "").replace("\n", "").replace("\r", "").upper()
    
    if not clean_dna:
        raise ValueError("DNA strand string is empty.")
    if len(clean_dna) % 4 != 0:
        raise ValueError(f"Invalid DNA strand length ({len(clean_dna)}): must represent complete 4-base byte sequences.")
        
    data = bytearray()
    for i in range(0, len(clean_dna), 4):
        byte_val = 0
        for j in range(4):
            char = clean_dna[i+j]
            try:
                val = DNA_BASES.index(char)
            except ValueError:
                raise ValueError(f"Invalid DNA nucleotide base detected: '{char}'")
            byte_val = (byte_val << 2) | val
        data.append(byte_val)
    return bytes(data)

# ==========================================
# CASCADE UNSCRAMBLER
# ==========================================
def inner_complex_unscramble(scrambled_data: bytes, cascade_key: bytes, depth: int, salt: bytes) -> bytes:
    if len(scrambled_data) % 16 != 0:
        raise ValueError("Cascade Unscramble failed: data not aligned to 16-byte blocks.")
        
    out_data = bytearray(len(scrambled_data))
    previous_block = bytearray(salt)
    
    for i in range(0, len(scrambled_data), 16):
        block = bytearray(scrambled_data[i:i+16])
        mixed_block = bytearray(block)
        
        # Reverse the block reversal
        mixed_block.reverse()
        
        # Deep Depth Loops in Reverse
        for level in range(depth, 0, -1):
            shift = level % 32
            for j in range(16):
                key_byte = cascade_key[(j + shift) % 32]
                mixed_block[j] ^= key_byte
                
        # Reverse CBC XOR
        for j in range(16):
            out_data[i+j] = mixed_block[j] ^ previous_block[j]
            
        previous_block = block
        
    # PKCS7 Unpadding
    pad_len = out_data[-1]
    if pad_len < 1 or pad_len > 16:
        raise ValueError("Cascade Unscramble failed: invalid PKCS7 padding.")
        
    return bytes(out_data[:-pad_len])

# ==========================================
# DECRYPTION PIPELINE
# ==========================================
class AegisDecoder:
    def __init__(self, password: str, iterations: int = 100000, expected_depth: int = 50):
        self.password = password
        self.iterations = iterations
        self.expected_depth = expected_depth

    def process(self, package_bytes: bytes) -> str:
        if len(package_bytes) < 16 + 12 + 2 + 16:
            raise ValueError("Ciphertext package is corrupted or too short.")
            
        # Parse the package structure
        salt = package_bytes[0:16]
        iv = package_bytes[16:28]
        depth_header = package_bytes[28:30]
        ciphertext = package_bytes[30:]
        
        embedded_depth = (depth_header[0] << 8) | depth_header[1]
        if embedded_depth != self.expected_depth:
            TerminalUI.log(f"Warning: Embedded Cascade Depth ({embedded_depth}) differs from input ({self.expected_depth}). Using Embedded...", "WARN")
            
        actual_depth = embedded_depth
        
        TerminalUI.log("Deriving key material using salt extracted from the secure envelope...", "INFO")
        key_material = hashlib.pbkdf2_hmac(
            'sha256',
            self.password.encode('utf-8'),
            salt,
            self.iterations,
            dklen=64
        )
        aes_key = key_material[:32]
        cascade_key = key_material[32:]
        
        TerminalUI.log("Decrypting and authenticating AES-256-GCM envelope...", "INFO")
        aesgcm = AESGCM(aes_key)
        
        try:
            decrypted_bytes = aesgcm.decrypt(iv, ciphertext, None)
        except Exception:
            raise ValueError("Decryption failed. Signature authenticator check failed (wrong password or iterations?).")
            
        TerminalUI.log(f"AES Authenticated! Unrolling Cascade Scrambler labyrinth (Depth {actual_depth})...", "INFO")
        raw_data = inner_complex_unscramble(decrypted_bytes, cascade_key, actual_depth, salt)
        return raw_data.decode('utf-8')

# ==========================================
# MAIN ROUTINE
# ==========================================
def main():
    print("\n" + "="*50)
    print("   AEGIS SHIELD: FUTURISTIC DECODER CORE   ")
    print("="*50)
    
    load = input("[?] Load secure envelope from file? (y/n): ").lower()
    if load == 'y':
        filename = input("[>] Enter filename to read: ").strip()
        try:
            with open(filename, 'r', encoding='utf-8') as f:
                raw_payload = f.read().strip()
        except FileNotFoundError:
            TerminalUI.log(f"File '{filename}' not found.", "ERR")
            return
    else:
        raw_payload = input("\n[>] Paste secure DNA strand or Hex sequence:\n").strip()

    if not raw_payload:
        TerminalUI.log("Aborted: Empty input.", "ERR")
        return

    # Auto-detect representation
    try:
        # Check if input is a hex string
        if all(c in "0123456789abcdefABCDEF \n\r:" for c in raw_payload):
            TerminalUI.log("Formatting input as Hex Matrix...", "INFO")
            clean_hex = "".join(c for c in raw_payload if c in "0123456789abcdefABCDEF")
            package_bytes = bytes.fromhex(clean_hex)
        else:
            TerminalUI.log("Formatting input as Cyber-DNA strand...", "INFO")
            package_bytes = dna_to_bytes(raw_payload)
    except Exception as e:
        TerminalUI.log(f"Parser failure: {e}", "ERR")
        return

    password = input("[>] Enter decryption password/phrase: ")
    try:
        iterations = int(input("[>] Enter expected iterations [default 100000]: ") or "100000")
    except ValueError:
        TerminalUI.log("Must enter valid number. Using 100000.", "WARN")
        iterations = 100000
        
    try:
        cascade_depth = int(input("[>] Enter expected Quantum Cascade Depth [default 50]: ") or "50")
    except ValueError:
        TerminalUI.log("Must enter valid number. Using 50.", "WARN")
        cascade_depth = 50

    decoder = AegisDecoder(password, iterations, cascade_depth)
    try:
        decrypted_message = decoder.process(package_bytes)
        print("\n" + "="*50)
        print("  🔓 DECRYPTED SECURITY ENVELOPE")
        print("="*50)
        print(decrypted_message)
        print("="*50 + "\n")
        TerminalUI.log("Decryption completed and authenticated successfully.", "SUCCESS")
    except Exception as e:
        TerminalUI.log(str(e), "ERR")

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n[*] Shield decoder sequence aborted.")
        sys.exit(0)