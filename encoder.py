"""
=============================================================================
 AEGIS SHIELD: SECURE CRYPTOGRAPHIC ENCODER
 Architecture: AES-256-GCM, PBKDF2 SHA-256 Key Derivation, Cyber-DNA Codons
=============================================================================
"""

import os
import sys
import math
import string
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

    @staticmethod
    def progress_bar(iteration: int, total: int, prefix: str = '', length: int = 40):
        percent = ("{0:.1f}").format(100 * (iteration / float(total)))
        filled_length = int(length * iteration // total)
        bar = '█' * filled_length + '-' * (length - filled_length)
        sys.stdout.write(f'\r{prefix} |{bar}| {percent}% Complete')
        sys.stdout.flush()
        if iteration == total:
            print()

# ==========================================
# SECURITY POLICY ENGINE
# ==========================================
class PasswordPolicy:
    @staticmethod
    def calculate_entropy(password: str) -> float:
        if not password: return 0.0
        pool = 0
        if any(c.islower() for c in password): pool += 26
        if any(c.isupper() for c in password): pool += 26
        if any(c.isdigit() for c in password): pool += 10
        if any(c in string.punctuation for c in password): pool += len(string.punctuation)
        return len(password) * math.log2(pool) if pool > 0 else 0.0

    @staticmethod
    def enforce() -> str:
        TerminalUI.log("Password Policy: Optimal complexity is >= 16 chars with symbols/letters/digits.", "WARN")
        while True:
            import getpass
            try:
                pwd = getpass.getpass("Enter secure password/phrase (Hidden): ")
            except Exception:
                pwd = input("Enter secure password/phrase: ")

            if not pwd:
                TerminalUI.log("Password cannot be empty.", "ERR")
                continue

            entropy = PasswordPolicy.calculate_entropy(pwd)
            TerminalUI.log(f"Password accepted. Entropy: {entropy:.2f} bits.", "SUCCESS")
            return pwd

# ==========================================
# REPRESENTATION CONVERTER
# ==========================================
def bytes_to_dna(data: bytes) -> str:
    """Encodes standard byte array to beautiful Cyber-DNA nucleotides."""
    dna = []
    for b in data:
        dna.append(DNA_BASES[(b >> 6) & 3])
        dna.append(DNA_BASES[(b >> 4) & 3])
        dna.append(DNA_BASES[(b >> 2) & 3])
        dna.append(DNA_BASES[b & 3])
    
    dna_str = "".join(dna)
    # Group in triplets separated by dashes for visually premium aesthetic
    codons = [dna_str[i:i+3] for i in range(0, len(dna_str), 3)]
    return "-".join(codons)

# ==========================================
# CASCADE SCRAMBLER
# ==========================================
def inner_complex_scramble(raw_data: bytes, cascade_key: bytes, depth: int, salt: bytes) -> bytes:
    # 1. PKCS7 Padding to 16-byte blocks
    pad_len = 16 - (len(raw_data) % 16)
    padded_data = raw_data + bytes([pad_len] * pad_len)
    
    out_data = bytearray(len(padded_data))
    previous_block = bytearray(salt)
    
    for i in range(0, len(padded_data), 16):
        block = padded_data[i:i+16]
        mixed_block = bytearray(16)
        
        # Initial CBC XOR
        for j in range(16):
            mixed_block[j] = block[j] ^ previous_block[j]
            
        # Deep Depth Loops
        for level in range(1, depth + 1):
            shift = level % 32
            for j in range(16):
                key_byte = cascade_key[(j + shift) % 32]
                mixed_block[j] ^= key_byte
                
        # Block Reversal
        mixed_block.reverse()
        
        out_data[i:i+16] = mixed_block
        previous_block = mixed_block
        
    return bytes(out_data)

# ==========================================
# ENCRYPTION PIPELINE
# ==========================================
class AegisEncoder:
    def __init__(self, password: str, iterations: int = 100000, cascade_depth: int = 50):
        self.password = password
        self.iterations = iterations
        self.cascade_depth = cascade_depth
        self.salt = os.urandom(16)
        self.iv = os.urandom(12)

    def process(self, plaintext: str) -> bytes:
        TerminalUI.log("Deriving cryptographic keys via PBKDF2-HMAC-SHA256...", "INFO")
        # Derive 64 bytes
        key_material = hashlib.pbkdf2_hmac(
            'sha256', 
            self.password.encode('utf-8'), 
            self.salt, 
            self.iterations, 
            dklen=64
        )
        aes_key = key_material[:32]
        cascade_key = key_material[32:]
        
        TerminalUI.log(f"Applying internal Cascade Scrambler (Depth {self.cascade_depth})...", "INFO")
        scrambled_data = inner_complex_scramble(plaintext.encode('utf-8'), cascade_key, self.cascade_depth, self.salt)
        
        TerminalUI.log("Locking payload inside authenticated AES-256-GCM envelope...", "INFO")
        aesgcm = AESGCM(aes_key)
        ciphertext = aesgcm.encrypt(self.iv, scrambled_data, None)
        
        depth_header = bytes([(self.cascade_depth >> 8) & 255, self.cascade_depth & 255])
        
        # Assemble package: salt (16) | iv (12) | depth_header (2) | ciphertext + tag
        return self.salt + self.iv + depth_header + ciphertext

# ==========================================
# MAIN ROUTINE
# ==========================================
def main():
    print("\n" + "="*50)
    print("   AEGIS SHIELD: FUTURISTIC ENCODER CORE   ")
    print("="*50)
    
    message = input("[>] Enter secret message to encrypt: ").strip()
    if not message:
        TerminalUI.log("Aborted: Empty message.", "ERR")
        return
        
    password = PasswordPolicy.enforce()
    
    try:
        iterations = int(input("[>] Enter iterations [default 100000]: ") or "100000")
    except ValueError:
        TerminalUI.log("Must enter valid number. Using 100000.", "WARN")
        iterations = 100000
        
    try:
        cascade_depth = int(input("[>] Enter Quantum Cascade Depth [default 50]: ") or "50")
    except ValueError:
        TerminalUI.log("Must enter valid number. Using 50.", "WARN")
        cascade_depth = 50
            
    encoder = AegisEncoder(password, iterations, cascade_depth)
    package_bytes = encoder.process(message)
    
    print("\n" + "="*50)
    print(" CHOOSE YOUR SECURE REPRESENTATION")
    print("="*50)
    print(" 1. Cyber-DNA Sequence (🧬 Default)")
    print(" 2. Standard Hex Matrix (💾 Compatible)")
    print("="*50)
    
    choice = input("[?] Select representation format (1/2): ").strip() or "1"
    
    if choice == "2":
        output_text = package_bytes.hex()
        TerminalUI.log("Successfully formatted as Hex Matrix.", "SUCCESS")
    else:
        output_text = bytes_to_dna(package_bytes)
        TerminalUI.log("Successfully formatted as Cyber-DNA strands.", "SUCCESS")
        
    print("\n" + "="*50)
    print(output_text)
    print("="*50)
    
    save = input("\n[?] Save output to file? (y/n): ").lower()
    if save == 'y':
        filename = input("[>] Enter filename (e.g., aegis_shield.txt): ").strip()
        if not filename:
            filename = "aegis_shield.txt"
        with open(filename, 'w', encoding='utf-8') as f:
            f.write(output_text)
        TerminalUI.log(f"Secure envelope written to {filename}", "SUCCESS")

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n[*] Shield encoder sequence aborted.")
        sys.exit(0)