import os
from encoder import AegisEncoder
from decoder import AegisDecoder

def test_cascade():
    pwd = "MySuperSecretPassword123!"
    msg = "This is a secret message hidden inside the labyrinth."
    
    print("Testing encryption...")
    enc = AegisEncoder(pwd, iterations=1000, cascade_depth=42)
    package = enc.process(msg)
    
    print("Testing decryption...")
    dec = AegisDecoder(pwd, iterations=1000, expected_depth=42)
    decrypted_msg = dec.process(package)
    
    if msg == decrypted_msg:
        print("SUCCESS! Cascade matches perfectly.")
    else:
        print(f"FAILED! Expected '{msg}', got '{decrypted_msg}'")

if __name__ == "__main__":
    test_cascade()
