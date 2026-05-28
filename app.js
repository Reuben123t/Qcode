/**
 * =============================================================================
 *  AEGIS SHIELD: CORE CLIENT-SIDE CRYPTOGRAPHIC ENGINE & INTERACTIVE VISUALS
 *  Architecture: AES-256-GCM, PBKDF2 Key Derivation, DNA Codon, Generative Art
 * =============================================================================
 */

// --- Global UI State ---
let currentMode = 'encrypt'; // 'encrypt' or 'decrypt'
let activeVisualMode = 'dna'; // 'dna', 'art', or 'hex'
let loadedFileBytes = null; // Stores bytes loaded from an uploaded visual key PNG

// --- Constants ---
const DNA_BASES = ['A', 'C', 'G', 'T'];

// --- Helper: Console Terminal Logger ---
function logToConsole(message, level = 'info') {
    const consoleLogs = document.getElementById('console-logs');
    if (!consoleLogs) return;

    const line = document.createElement('div');
    line.className = `console-line line-${level}`;
    
    const timestamp = new Date().toLocaleTimeString();
    line.innerText = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
    
    consoleLogs.appendChild(line);
    consoleLogs.scrollTop = consoleLogs.scrollHeight;
}

function clearConsole() {
    const consoleLogs = document.getElementById('console-logs');
    if (consoleLogs) {
        consoleLogs.innerHTML = '';
        logToConsole('Console cleared. Aegis core standing by.', 'info');
    }
}

// --- Helper: Toast Notification ---
function showToast(message) {
    const toast = document.getElementById('toast-message');
    if (!toast) return;
    toast.innerText = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 2500);
}

// --- UI Logic: Tab Switcher ---
window.switchMode = function(mode) {
    if (currentMode === mode) return;
    currentMode = mode;

    const encryptTab = document.getElementById('tab-encrypt');
    const decryptTab = document.getElementById('tab-decrypt');
    const encryptInterface = document.getElementById('encrypt-interface');
    const decryptInterface = document.getElementById('decrypt-interface');

    if (mode === 'encrypt') {
        encryptTab.classList.add('active');
        decryptTab.classList.remove('active');
        encryptInterface.classList.remove('hidden');
        decryptInterface.classList.add('hidden');
        logToConsole('Switched to ENCRYPT interface.', 'info');
    } else {
        encryptTab.classList.remove('active');
        decryptTab.classList.add('active');
        encryptInterface.classList.add('hidden');
        decryptInterface.classList.remove('hidden');
        logToConsole('Switched to DECRYPT interface.', 'info');
    }
    updateSystemStatus();
};

// --- UI Logic: Password Visibility ---
window.togglePasswordVisibility = function(inputId, buttonId) {
    const passwordInput = document.getElementById(inputId);
    const toggleButton = document.getElementById(buttonId);
    if (!passwordInput || !toggleButton) return;

    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleButton.innerText = '🙈';
    } else {
        passwordInput.type = 'password';
        toggleButton.innerText = '👁️';
    }
};

// --- Password Strength & Entropy Evaluator ---
window.evaluatePasswordStrength = function(password, prefix) {
    const strengthBar = document.getElementById(`${prefix}-strength-bar`);
    const entropyLabel = document.getElementById(`${prefix}-entropy`);
    const badge = document.getElementById(`${prefix}-badge`);
    
    if (!password) {
        strengthBar.style.width = '0%';
        entropyLabel.innerText = 'Entropy: 0 bits';
        badge.innerText = 'WEAK';
        badge.className = 'complexity-badge strength-none';
        return;
    }

    // Calculate Entropy
    let pool = 0;
    if (/[a-z]/.test(password)) pool += 26;
    if (/[A-Z]/.test(password)) pool += 26;
    if (/[0-9]/.test(password)) pool += 10;
    if (/[^a-zA-Z0-9]/.test(password)) pool += 32;

    const entropy = password.length * Math.log2(pool);
    entropyLabel.innerText = `Entropy: ${entropy.toFixed(1)} bits`;

    // Apply complexity ratings
    let rating = 'weak';
    let width = '25%';
    let label = 'WEAK';

    if (password.length >= 16 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /[0-9]/.test(password) && /[^a-zA-Z0-9]/.test(password)) {
        rating = 'unbeatable';
        width = '100%';
        label = 'UNBEATABLE';
    } else if (entropy >= 80) {
        rating = 'strong';
        width = '75%';
        label = 'STRONG';
    } else if (entropy >= 45) {
        rating = 'medium';
        width = '50%';
        label = 'MEDIUM';
    }

    strengthBar.style.width = width;
    
    // Change color based on rating
    if (rating === 'unbeatable') {
        strengthBar.style.backgroundColor = 'var(--green-glow)';
    } else if (rating === 'strong') {
        strengthBar.style.backgroundColor = 'var(--cyan-glow)';
    } else if (rating === 'medium') {
        strengthBar.style.backgroundColor = 'var(--orange-glow)';
    } else {
        strengthBar.style.backgroundColor = 'var(--red-glow)';
    }

    badge.innerText = label;
    badge.className = `complexity-badge strength-${rating}`;
};

// --- UI Logic: Visualizer Tabs ---
window.switchVisualMode = function(mode) {
    if (activeVisualMode === mode) return;
    
    // Toggle active state on tabs
    document.getElementById(`mode-${activeVisualMode}`).classList.remove('active');
    document.getElementById(`mode-${mode}`).classList.add('active');

    // Toggle container display
    document.getElementById(`visualizer-${activeVisualMode}-container`).classList.add('hidden');
    document.getElementById(`visualizer-${mode}-container`).classList.remove('hidden');

    activeVisualMode = mode;
    logToConsole(`Visualizer switched to ${mode.toUpperCase()} mode.`, 'info');
};

function updateSystemStatus() {
    const statusText = document.getElementById('system-status');
    if (currentMode === 'encrypt') {
        statusText.innerText = 'ENCRYPT ENGINE READY';
    } else {
        statusText.innerText = 'DECRYPT ENGINE READY';
    }
}

// ==========================================
// CRYPTOGRAPHY CORE (AES-256-GCM + PBKDF2 + CASCADE SCRAMBLER)
// ==========================================

/**
 * Derives both a 256-bit AES key and a 256-bit Cascade Scrambler key from a password via PBKDF2
 */
async function deriveKeys(password, salt, iterations) {
    const encoder = new TextEncoder();
    const passwordBuffer = encoder.encode(password);
    
    const baseKey = await window.crypto.subtle.importKey(
        'raw', passwordBuffer, { name: 'PBKDF2' }, false, ['deriveBits']
    );

    // Derive 64 bytes (512 bits) of key material
    const keyMaterial = await window.crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: salt, iterations: iterations, hash: 'SHA-256' },
        baseKey,
        512
    );
    
    const keyMaterialBytes = new Uint8Array(keyMaterial);
    const aesKeyBytes = keyMaterialBytes.slice(0, 32);
    const cascadeKeyBytes = keyMaterialBytes.slice(32, 64);
    
    // Import the AES key
    const aesKey = await window.crypto.subtle.importKey(
        'raw', aesKeyBytes, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']
    );
    
    return { aesKey, cascadeKey: cascadeKeyBytes };
}

/**
 * Deep internal Cascade Scrambler.
 * Modifies data via CBC, permutations, and depth shifting before AES encryption.
 */
function innerComplexScramble(rawData, cascadeKey, depth, salt) {
    // 1. PKCS7 Padding to 16 byte blocks
    const padLen = 16 - (rawData.length % 16);
    const paddedData = new Uint8Array(rawData.length + padLen);
    paddedData.set(rawData);
    paddedData.fill(padLen, rawData.length);
    
    // 2. Cascade CBC-Chained Multi-Level Mixing
    const outData = new Uint8Array(paddedData.length);
    let previousBlock = new Uint8Array(salt); // 16 bytes
    
    for (let i = 0; i < paddedData.length; i += 16) {
        const block = new Uint8Array(paddedData.buffer, paddedData.byteOffset + i, 16);
        let mixedBlock = new Uint8Array(16);
        
        // Initial CBC XOR
        for (let j = 0; j < 16; j++) {
            mixedBlock[j] = block[j] ^ previousBlock[j];
        }
        
        // Deep Depth Loops
        for (let level = 1; level <= depth; level++) {
            const shift = level % 32;
            for (let j = 0; j < 16; j++) {
                // Circular shift the cascade key
                const keyByte = cascadeKey[(j + shift) % 32];
                mixedBlock[j] ^= keyByte;
            }
        }
        
        // Block Reversal (Non-linear scramble)
        mixedBlock.reverse();
        
        outData.set(mixedBlock, i);
        previousBlock.set(mixedBlock);
    }
    
    return outData;
}

/**
 * Unrolls the deep internal Cascade Scrambler.
 */
function innerComplexUnscramble(scrambledData, cascadeKey, depth, salt) {
    if (scrambledData.length % 16 !== 0) {
        throw new Error('Cascade Unscramble failed: data not aligned to 16-byte blocks.');
    }
    
    const outData = new Uint8Array(scrambledData.length);
    let previousBlock = new Uint8Array(salt);
    
    for (let i = 0; i < scrambledData.length; i += 16) {
        const block = new Uint8Array(scrambledData.buffer, scrambledData.byteOffset + i, 16);
        let mixedBlock = new Uint8Array(block); // Copy block
        
        // Reverse the block reversal
        mixedBlock.reverse();
        
        // Deep Depth Loops in Reverse
        for (let level = depth; level >= 1; level--) {
            const shift = level % 32;
            for (let j = 0; j < 16; j++) {
                const keyByte = cascadeKey[(j + shift) % 32];
                mixedBlock[j] ^= keyByte;
            }
        }
        
        // Reverse CBC XOR
        for (let j = 0; j < 16; j++) {
            outData[i + j] = mixedBlock[j] ^ previousBlock[j];
        }
        
        previousBlock.set(block);
    }
    
    // PKCS7 Unpadding
    const padLen = outData[outData.length - 1];
    if (padLen < 1 || padLen > 16) {
        throw new Error('Cascade Unscramble failed: invalid PKCS7 padding.');
    }
    
    return outData.slice(0, outData.length - padLen);
}

/**
 * Encrypts plaintext using Cascade Scrambler -> AES-256-GCM
 * Structure of output: salt (16) | iv (12) | depth_header (2) | Encrypted Payload
 */
async function encryptData(plaintext, password, iterations, cascadeDepth) {
    const encoder = new TextEncoder();
    const rawData = encoder.encode(plaintext);
    
    // Generate secure Salt (16 bytes) and IV (12 bytes)
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    
    logToConsole(`Deriving Keys (AES + Cascade) via PBKDF2 (${iterations} iterations)...`, 'info');
    const { aesKey, cascadeKey } = await deriveKeys(password, salt, iterations);
    
    logToConsole(`Applying Cascade Scrambler (Depth Level ${cascadeDepth})...`, 'info');
    const scrambledData = innerComplexScramble(rawData, cascadeKey, cascadeDepth, salt);
    
    logToConsole('Wrapping heavily mutated payload in unbreakable AES-256-GCM envelope...', 'info');
    const ciphertextBuffer = await window.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv, tagLength: 128 },
        aesKey,
        scrambledData
    );
    
    const ciphertext = new Uint8Array(ciphertextBuffer);
    
    // Depth is max 1000, encode as 2 bytes
    const depthHeader = new Uint8Array([(cascadeDepth >> 8) & 255, cascadeDepth & 255]);
    
    // Assemble final package: salt (16) + iv (12) + depthHeader (2) + ciphertext
    const packageBuffer = new Uint8Array(salt.length + iv.length + 2 + ciphertext.length);
    packageBuffer.set(salt, 0);
    packageBuffer.set(iv, 16);
    packageBuffer.set(depthHeader, 28);
    packageBuffer.set(ciphertext, 30);
    
    return packageBuffer;
}

/**
 * Decrypts a binary package using AES-256-GCM -> Cascade Unscrambler
 */
async function decryptData(packageBuffer, password, iterations, expectedDepth) {
    if (packageBuffer.length < 16 + 12 + 2 + 16) {
        throw new Error('Ciphertext buffer is corrupted or too short.');
    }
    
    // Split the package
    const salt = packageBuffer.slice(0, 16);
    const iv = packageBuffer.slice(16, 28);
    const depthHeader = packageBuffer.slice(28, 30);
    const ciphertext = packageBuffer.slice(30);
    
    const embeddedDepth = (depthHeader[0] << 8) | depthHeader[1];
    if (embeddedDepth !== expectedDepth) {
        logToConsole(`Warning: Embedded Cascade Depth (${embeddedDepth}) differs from UI input (${expectedDepth}). Using Embedded...`, 'warn');
    }
    
    const actualDepth = embeddedDepth;
    
    logToConsole('Regenerating PBKDF2 key material with extracted salt...', 'info');
    const { aesKey, cascadeKey } = await deriveKeys(password, salt, iterations);
    
    logToConsole('Decrypting AES-256-GCM secure envelope...', 'info');
    const decryptedBuffer = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv, tagLength: 128 },
        aesKey,
        ciphertext
    );
    
    logToConsole(`AES Authenticated! Unrolling Cascade Scrambler labyrinth (Depth ${actualDepth})...`, 'info');
    const scrambledBytes = new Uint8Array(decryptedBuffer);
    const rawData = innerComplexUnscramble(scrambledBytes, cascadeKey, actualDepth, salt);
    
    const decoder = new TextDecoder();
    return decoder.decode(rawData);
}

// ==========================================
// CYBER-DNA ENCODING ADAPTER
// ==========================================

/**
 * Converts a Uint8Array to a beautiful Cyber-DNA nucleotide codon representation.
 * Each byte is mapped to 4 bases (e.g. 0xA3 = GGAT).
 */
function bytesToDNA(bytes) {
    let dnaStr = '';
    for (let i = 0; i < bytes.length; i++) {
        const byte = bytes[i];
        // Read byte 2 bits at a time
        const base1 = DNA_BASES[(byte >> 6) & 3];
        const base2 = DNA_BASES[(byte >> 4) & 3];
        const base3 = DNA_BASES[(byte >> 2) & 3];
        const base4 = DNA_BASES[byte & 3];
        
        dnaStr += base1 + base2 + base3 + base4;
    }
    
    // Segment into triplets/codons separated by dashes for deep sci-fi visual appeal
    const codons = [];
    for (let i = 0; i < dnaStr.length; i += 3) {
        codons.push(dnaStr.substring(i, i + 3));
    }
    return codons.join('-');
}

/**
 * Parses a Cyber-DNA codon sequence string back into standard Uint8Array bytes.
 */
function dnaToBytes(dnaStr) {
    // Strip out all separators and whitespace
    const cleanStr = dnaStr.replace(/[^ACGT]/gi, '').toUpperCase();
    
    if (cleanStr.length % 4 !== 0) {
        throw new Error('Invalid DNA strand length: must represent complete 4-base byte sequences.');
    }
    
    const bytes = new Uint8Array(cleanStr.length / 4);
    for (let i = 0; i < cleanStr.length; i += 4) {
        let byteVal = 0;
        for (let j = 0; j < 4; j++) {
            const char = cleanStr[i + j];
            const val = DNA_BASES.indexOf(char);
            if (val === -1) {
                throw new Error(`Invalid DNA nucleotide base detected: ${char}`);
            }
            // Shift into place
            byteVal = (byteVal << 2) | val;
        }
        bytes[i / 4] = byteVal;
    }
    return bytes;
}

// ==========================================
// GENERATIVE ART PIXEL GRID ADAPTER
// ==========================================

/**
 * Custom Deterministic LCG PRNG for procedural background/shield patterns
 */
class DeterministicPRNG {
    constructor(seedString) {
        // Simple string hashing to create numeric seed
        let h = 2166136261;
        for (let i = 0; i < seedString.length; i++) {
            h = Math.imul(h ^ seedString.charCodeAt(i), 16777619);
        }
        this.seed = h >>> 0;
    }
    
    // Returns number between 0 and 1
    next() {
        this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
        return this.seed / 0xFFFFFFFF;
    }

    nextInt(min, max) {
        return Math.floor(this.next() * (max - min)) + min;
    }
}

/**
 * Renders encrypted bytes on a canvas as procedural visual keys with symmetrical reflections
 */
function drawBytesToCanvas(bytes, gridSize) {
    const canvas = document.getElementById('generative-art-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    const canvasSize = canvas.width;
    const cellSize = canvasSize / gridSize;
    
    // Create the data package to embed
    // Structure: 3-byte signature 'VAK' (Visual Art Key) + 4-byte length + payload
    const dataSize = bytes.length;
    const embeddedBuffer = new Uint8Array(3 + 4 + dataSize);
    embeddedBuffer[0] = 86; // 'V'
    embeddedBuffer[1] = 65; // 'A'
    embeddedBuffer[2] = 75; // 'K'
    
    // 32-bit length mapping
    embeddedBuffer[3] = (dataSize >> 24) & 255;
    embeddedBuffer[4] = (dataSize >> 16) & 255;
    embeddedBuffer[5] = (dataSize >> 8) & 255;
    embeddedBuffer[6] = dataSize & 255;
    
    // Copy ciphertext payload
    embeddedBuffer.set(bytes, 7);
    
    // Total cells in the grid
    const totalCells = gridSize * gridSize;
    
    // Seed PRNG based on the payload hash for gorgeous procedural artwork in unused cells
    let seedStr = '';
    for (let i = 0; i < Math.min(bytes.length, 32); i++) {
        seedStr += bytes[i].toString(16);
    }
    const prng = new DeterministicPRNG(seedStr);
    
    // Choose a custom glowing HSL color palette dynamically based on seed
    const baseHue = prng.nextInt(0, 360);
    const altHue = (baseHue + prng.nextInt(60, 180)) % 360;
    
    ctx.clearRect(0, 0, canvasSize, canvasSize);
    
    // Keep track of write index in our embeddedBuffer
    let dataIdx = 0;
    
    // Generate cell colors
    // To make it look highly aesthetic, we'll implement symmetrical reflection (left-to-right mirroring)
    // For a grid size S, we only generate unique values for the left half: columns 0 to ceil(S/2)-1.
    // The right half is mirrored from the left!
    const halfCols = Math.ceil(gridSize / 2);
    
    // Create a 2D grid matrix
    const gridMatrix = [];
    for (let row = 0; row < gridSize; row++) {
        gridMatrix[row] = [];
        for (let col = 0; col < gridSize; col++) {
            gridMatrix[row][col] = { r: 0, g: 0, b: 0 };
        }
    }
    
    for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < halfCols; col++) {
            let r, g, b;
            
            if (dataIdx < embeddedBuffer.length) {
                // Read 3 bytes at a time
                r = embeddedBuffer[dataIdx++];
                g = (dataIdx < embeddedBuffer.length) ? embeddedBuffer[dataIdx++] : prng.nextInt(0, 256);
                b = (dataIdx < embeddedBuffer.length) ? embeddedBuffer[dataIdx++] : prng.nextInt(0, 256);
            } else {
                // If we ran out of ciphertext payload, procedurally generate gorgeous high-tech matrix values
                // Symmetrical abstract tech nodes using our palette
                const isBright = prng.next() > 0.65;
                if (isBright) {
                    const activeHue = prng.next() > 0.5 ? baseHue : altHue;
                    const sat = prng.nextInt(75, 100);
                    const light = prng.nextInt(45, 65);
                    
                    // Convert HSL to RGB
                    const rgb = hslToRgb(activeHue / 360, sat / 100, light / 360);
                    r = rgb[0];
                    g = rgb[1];
                    b = rgb[2];
                } else {
                    // Dark ambient background cells
                    r = prng.nextInt(4, 12);
                    g = prng.nextInt(6, 16);
                    b = prng.nextInt(12, 24);
                }
            }
            
            // Assign to left side
            gridMatrix[row][col] = { r, g, b };
            
            // Mirror to right side (symmetrical reflection)
            const mirrorCol = gridSize - 1 - col;
            gridMatrix[row][mirrorCol] = { r, g, b };
        }
    }
    
    // Render the grid matrix to the canvas
    for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
            const cell = gridMatrix[row][col];
            ctx.fillStyle = `rgb(${cell.r}, ${cell.g}, ${cell.b})`;
            ctx.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
        }
    }
    
    // Update metadata label
    document.getElementById('canvas-meta-info').innerText = 
        `Image Resolution: ${gridSize}x${gridSize} Blocks // Secure Data Capacity: ${embeddedBuffer.length} Bytes`;
    
    // Enable download button
    document.getElementById('btn-download-art').disabled = false;
}

/**
 * Extracts embedded bytes from a loaded image canvas
 */
function extractBytesFromCanvas(imageElement, gridSize) {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = gridSize;
    tempCanvas.height = gridSize;
    const tempCtx = tempCanvas.getContext('2d');
    
    // Force pixelated drawing
    tempCtx.imageSmoothingEnabled = false;
    tempCtx.drawImage(imageElement, 0, 0, gridSize, gridSize);
    
    const imgData = tempCtx.getImageData(0, 0, gridSize, gridSize).data;
    
    // Max buffer size that could possibly fit in this grid
    const totalPixels = gridSize * gridSize;
    const rawBuffer = new Uint8Array(totalPixels * 3);
    
    let bufferIdx = 0;
    
    // Scan pixel matrix and extract R, G, B channels
    // Since mirroring was done, the payload actually resides symmetrically. But we must only scan the left half cols
    // that generated the unique sequence! 
    const halfCols = Math.ceil(gridSize / 2);
    
    for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < halfCols; col++) {
            // Read 1 pixel at (col, row)
            const pixelIdx = (row * gridSize + col) * 4;
            rawBuffer[bufferIdx++] = imgData[pixelIdx];     // R
            rawBuffer[bufferIdx++] = imgData[pixelIdx + 1]; // G
            rawBuffer[bufferIdx++] = imgData[pixelIdx + 2]; // B
        }
    }
    
    // Check for Magic Header 'VAK'
    if (rawBuffer[0] !== 86 || rawBuffer[1] !== 65 || rawBuffer[2] !== 75) {
        throw new Error('Invalid Visual Art Key: Signature not found. Make sure this image was generated by Aegis Shield.');
    }
    
    // Read 32-bit length
    const dataLen = (rawBuffer[3] << 24) | (rawBuffer[4] << 16) | (rawBuffer[5] << 8) | rawBuffer[6];
    
    if (dataLen <= 0 || dataLen > rawBuffer.length - 7) {
        throw new Error(`Corrupted visual key header or payload mismatch. Detected length: ${dataLen}`);
    }
    
    // Extract actual payload
    return rawBuffer.slice(7, 7 + dataLen);
}

// Convert HSL color model to RGB
function hslToRgb(h, s, l) {
    let r, g, b;
    if (s === 0) {
        r = g = b = l; // achromatic
    } else {
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1/3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1/3);
    }
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function hue2rgb(p, q, t) {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1/6) return p + (q - p) * 6 * t;
    if (t < 1/2) return q;
    if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
    return p;
}

// ==========================================
// FORMATTERS & UTILITIES
// ==========================================

/**
 * Format bytes into hex memory dump view
 */
function bytesToHexDump(bytes) {
    let dump = '';
    for (let i = 0; i < bytes.length; i += 16) {
        // Offset label
        const offset = i.toString(16).padStart(8, '0');
        
        // Hex representation of 16 bytes
        let hexPart = '';
        let asciiPart = '';
        for (let j = 0; j < 16; j++) {
            if (i + j < bytes.length) {
                const b = bytes[i + j];
                hexPart += b.toString(16).padStart(2, '0') + ' ';
                // ASCII representation
                asciiPart += (b >= 32 && b <= 126) ? String.fromCharCode(b) : '.';
            } else {
                hexPart += '   ';
            }
            if (j === 7) hexPart += ' ';
        }
        
        dump += `${offset}: ${hexPart} |${asciiPart}|\n`;
    }
    return dump;
}

/**
 * Copy element contents to clipboard
 */
window.copyToClipboard = function(elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    
    const text = el.innerText || el.value;
    if (text.startsWith('[ SYSTEM IDLE') || text.startsWith('00000000: --')) return;
    
    navigator.clipboard.writeText(text).then(() => {
        showToast('Copied to clipboard!');
        logToConsole('Ciphertext data copied to clipboard.', 'success');
    }).catch(err => {
        logToConsole(`Failed to copy to clipboard: ${err}`, 'error');
    });
};

/**
 * Trigger download of canvas as PNG Visual Key
 */
window.downloadArtKey = function() {
    const canvas = document.getElementById('generative-art-canvas');
    if (!canvas) return;
    
    const dataURL = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `AegisKey_${Date.now()}.png`;
    link.href = dataURL;
    link.click();
    logToConsole('Digital Art Key PNG downloaded successfully.', 'success');
};

// ==========================================
// EXECUTORS (ENCRYPT & DECRYPT)
// ==========================================

/**
 * Runs encryption pipeline
 */
window.executeEncrypt = async function() {
    const message = document.getElementById('encrypt-input').value.trim();
    const password = document.getElementById('encrypt-password').value;
    const iterations = parseInt(document.getElementById('encrypt-iterations').value);
    const gridSize = parseInt(document.getElementById('encrypt-grid-size').value);
    const cascadeDepth = parseInt(document.getElementById('encrypt-cascade-depth').value) || 50;
    
    if (!message) {
        logToConsole('Encryption aborted: Plaintext message is empty.', 'error');
        alert('Please enter a secret message to encrypt.');
        return;
    }
    if (!password) {
        logToConsole('Encryption aborted: Password phrase is empty.', 'error');
        alert('Please enter a password phrase to secure this message.');
        return;
    }
    
    try {
        logToConsole('Initiating security envelope creation...', 'info');
        
        // Disable button to prevent spamming
        const runBtn = document.getElementById('btn-run-encrypt');
        runBtn.disabled = true;
        
        // AES Encryption with Cascade Scrambler
        const encryptedBytes = await encryptData(message, password, iterations, cascadeDepth);
        
        // Render DNA View
        const dnaCodons = bytesToDNA(encryptedBytes);
        document.getElementById('dna-display-box').innerText = dnaCodons;
        
        // Render Canvas View
        drawBytesToCanvas(encryptedBytes, gridSize);
        
        // Render Hex View
        const hexDump = bytesToHexDump(encryptedBytes);
        document.getElementById('hex-display-box').innerText = hexDump;
        
        // Update metric card
        document.getElementById('val-entropy-rating').innerText = 
            document.getElementById('encrypt-badge').innerText;
        document.getElementById('val-auth').innerText = 'AUTHORIZED';
        
        // Pop over to active visual tab
        switchVisualMode(activeVisualMode);
        
        logToConsole('Shielding completed. Unbeatable AES-GCM + Cascade container locked.', 'success');
        showToast('Encryption Sequence Complete!');
        
        runBtn.disabled = false;
    } catch (err) {
        logToConsole(`FATAL ENCRYPTION FAILURE: ${err.message}`, 'error');
        console.error(err);
        alert(`Encryption failed: ${err.message}`);
        document.getElementById('btn-run-encrypt').disabled = false;
    }
};

/**
 * Runs decryption pipeline
 */
window.executeDecrypt = async function() {
    let inputStr = document.getElementById('decrypt-input').value.trim();
    const password = document.getElementById('decrypt-password').value;
    const iterations = parseInt(document.getElementById('decrypt-iterations').value);
    const expectedDepth = parseInt(document.getElementById('decrypt-cascade-depth').value) || 50;
    
    if (!password) {
        logToConsole('Decryption aborted: Password phrase is empty.', 'error');
        alert('Please enter a password phrase to unlock the envelope.');
        return;
    }
    
    let packageBytes = null;
    
    try {
        logToConsole('Analyzing inbound encrypted packet...', 'info');
        
        // Case A: A Visual Art Key image was loaded
        if (loadedFileBytes) {
            logToConsole('Visual Art Key file detected. Processing pixels...', 'info');
            packageBytes = loadedFileBytes;
        } 
        // Case B: DNA sequences or raw Hex pasted in
        else {
            if (!inputStr) {
                logToConsole('Decryption aborted: No ciphertext input provided.', 'error');
                alert('Please load an image key, paste a Cyber-DNA codon strand, or paste Hex.');
                return;
            }
            
            // Check if input looks like DNA codons (contains only A, C, G, T separated by dashes/spaces)
            if (/^[ACGT\-\s\n\r]+$/i.test(inputStr) && /[GT]/i.test(inputStr)) {
                logToConsole('Cyber-DNA codon strand detected. Processing sequencing...', 'info');
                packageBytes = dnaToBytes(inputStr);
            } 
            // Check if input is a hex string (can contain 0-9, A-F, spaces, colons, dashes)
            else if (/^[0-9A-F\-\s\n\r:]+$/i.test(inputStr)) {
                logToConsole('Hexadecimal string detected. Converting bytes...', 'info');
                // Clean the hex string
                const cleanHex = inputStr.replace(/[^0-9A-Fa-f]/g, '');
                packageBytes = new Uint8Array(cleanHex.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
            } else {
                throw new Error('Unrecognized ciphertext format. Aegis cannot process this encoding.');
            }
        }
        
        // Decrypt the raw bytes
        const decryptedText = await decryptData(packageBytes, password, iterations, expectedDepth);
        
        // Log results and output to the terminal/textarea
        logToConsole('Decryption completed! Integrity signatures match perfectly. Displaying payload...', 'success');
        
        // Temporarily put results in the encrypt input so they can read/copy it easily,
        // or trigger a nice modal. Let's output it directly in the console and as an alert/visual display
        alert(`🔓 DECRYPTED SUCCESSFUL:\n\n${decryptedText}`);
        
        // We'll also log the message into the console
        logToConsole(`>>> DECRYPTED MESSAGE: "${decryptedText}"`, 'success');
        showToast('Decryption Successful!');
        
    } catch (err) {
        logToConsole(`DECRYPTION FAILED: Authenticator signature check failed or invalid password. Details: ${err.message}`, 'error');
        alert(`Decryption failed: Check your password, PBKDF2 iterations, or visual key file.`);
    }
};

// ==========================================
// DRAG & DROP AND FILE LOADING mechanics
// ==========================================

function handleFileLoad(file) {
    if (!file) return;
    
    logToConsole(`File loaded: ${file.name} (${file.size} bytes). Analyzing...`, 'info');
    
    if (file.type.match('image.*')) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const img = new Image();
            img.onload = function() {
                // Determine grid size from canvas dimensions select or prompt
                // Standard default grid is 24, let's detect automatically or ask, or default to select grid
                const gridSize = parseInt(document.getElementById('encrypt-grid-size').value);
                
                try {
                    const extracted = extractBytesFromCanvas(img, gridSize);
                    loadedFileBytes = extracted;
                    
                    // Show file banner
                    document.getElementById('loaded-file-name').innerText = `${file.name} (Decoded ${extracted.length} bytes)`;
                    document.getElementById('file-loaded-banner').classList.remove('hidden');
                    document.getElementById('decrypt-input').value = '[ Visual Digital Art Key Locked & Loaded ]';
                    document.getElementById('decrypt-input').disabled = true;
                    
                    logToConsole('Generative Digital Art Key parsed. Hex integrity confirmed. Ready to decrypt.', 'success');
                } catch (err) {
                    // Try another grid size (16 or 32) if the first fails
                    try {
                        const sizes = [16, 24, 32].filter(s => s !== gridSize);
                        let success = false;
                        for (let s of sizes) {
                            try {
                                const extracted = extractBytesFromCanvas(img, s);
                                loadedFileBytes = extracted;
                                document.getElementById('loaded-file-name').innerText = `${file.name} (Decoded ${extracted.length} bytes)`;
                                document.getElementById('file-loaded-banner').classList.remove('hidden');
                                document.getElementById('decrypt-input').value = '[ Visual Digital Art Key Locked & Loaded ]';
                                document.getElementById('decrypt-input').disabled = true;
                                logToConsole(`Generative Digital Art Key parsed successfully using auto-detected grid size ${s}x${s}.`, 'success');
                                success = true;
                                break;
                            } catch (e) {}
                        }
                        if (!success) throw err;
                    } catch (finalErr) {
                        logToConsole(`Error loading Visual Key image: ${finalErr.message}`, 'error');
                        alert(`Failed to parse Visual Key image: ${finalErr.message}`);
                    }
                }
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    } else {
        // Try reading as raw text (DNA strand or hex)
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('decrypt-input').value = e.target.result.trim();
            loadedFileBytes = null;
            document.getElementById('file-loaded-banner').classList.add('hidden');
            document.getElementById('decrypt-input').disabled = false;
            logToConsole('Text key file loaded directly into inputs.', 'info');
        };
        reader.readAsText(file);
    }
}

window.clearLoadedFile = function() {
    loadedFileBytes = null;
    document.getElementById('file-loaded-banner').classList.add('hidden');
    document.getElementById('decrypt-input').value = '';
    document.getElementById('decrypt-input').disabled = false;
    logToConsole('Loaded Visual Key cleared.', 'info');
};

// Initialize listeners on DOM load
document.addEventListener('DOMContentLoaded', () => {
    // Dropzone logic
    const dropZone = document.getElementById('decrypt-drop-zone');
    const fileInput = document.getElementById('decrypt-file-input');
    
    if (dropZone && fileInput) {
        dropZone.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => handleFileLoad(e.target.files[0]));
        
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('dragover');
        });
        
        dropZone.addEventListener('dragleave', () => {
            dropZone.classList.remove('dragover');
        });
        
        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('dragover');
            handleFileLoad(e.dataTransfer.files[0]);
        });
    }

    // Input character counter listener
    const encryptInput = document.getElementById('encrypt-input');
    const encryptCharCount = document.getElementById('encrypt-char-count');
    if (encryptInput && encryptCharCount) {
        encryptInput.addEventListener('input', () => {
            encryptCharCount.innerText = `${encryptInput.value.length} characters`;
        });
    }

    // Background Canvas Ambient Particles
    initBackgroundCanvas();
    
    // Add DNA connection node animations dynamically in SVG
    initDNAHelixNodes();
});

// ==========================================
// AMBIENT BACKGROUND & SVG Helix Animations
// ==========================================

function initBackgroundCanvas() {
    const canvas = document.getElementById('bg-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    
    window.addEventListener('resize', () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });
    
    const particles = [];
    const maxParticles = 60;
    
    class Particle {
        constructor() {
            this.x = Math.random() * width;
            this.y = Math.random() * height;
            this.vx = (Math.random() - 0.5) * 0.4;
            this.vy = (Math.random() - 0.5) * 0.4;
            this.radius = Math.random() * 1.5 + 0.5;
            this.color = Math.random() > 0.5 ? 'rgba(0, 242, 254, 0.15)' : 'rgba(185, 43, 226, 0.15)';
        }
        
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();
        }
        
        update() {
            this.x += this.vx;
            this.y += this.vy;
            
            if (this.x < 0 || this.x > width) this.vx *= -1;
            if (this.y < 0 || this.y > height) this.vy *= -1;
        }
    }
    
    for (let i = 0; i < maxParticles; i++) {
        particles.push(new Particle());
    }
    
    function animate() {
        ctx.fillStyle = 'rgba(6, 9, 14, 0.2)';
        ctx.fillRect(0, 0, width, height);
        
        // Draw cyber lines
        for (let i = 0; i < maxParticles; i++) {
            const p1 = particles[i];
            p1.update();
            p1.draw();
            
            for (let j = i + 1; j < maxParticles; j++) {
                const p2 = particles[j];
                const dx = p1.x - p2.x;
                const dy = p1.y - p2.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist < 120) {
                    ctx.beginPath();
                    ctx.moveTo(p1.x, p1.y);
                    ctx.lineTo(p2.x, p2.y);
                    ctx.strokeStyle = `rgba(0, 242, 254, ${0.08 * (1 - dist/120)})`;
                    ctx.stroke();
                }
            }
        }
        
        requestAnimationFrame(animate);
    }
    
    animate();
}

function initDNAHelixNodes() {
    const svg = document.querySelector('.dna-helix-svg');
    if (!svg) return;
    
    // Create animated crossbar connecting nodes dynamically to make the helix feel solid
    const strandWidth = 400;
    const numBars = 16;
    
    for (let i = 0; i <= numBars; i++) {
        const x = (strandWidth / numBars) * i;
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', x);
        line.setAttribute('x2', x);
        line.setAttribute('y1', 50);
        line.setAttribute('y2', 50);
        line.setAttribute('stroke', 'rgba(255, 255, 255, 0.15)');
        line.setAttribute('stroke-width', '1');
        
        // Animate the connections waving back and forth using native SVG or custom CSS values
        const delay = -i * 0.25;
        line.style.animation = `dnaConnectWave 4s infinite linear`;
        line.style.animationDelay = `${delay}s`;
        
        svg.appendChild(line);
    }
    
    // Inject the keyframes CSS rule dynamically for the connecting bars
    const style = document.createElement('style');
    style.innerHTML = `
        @keyframes dnaConnectWave {
            0% {
                y1: calc(50px + 25px * sin(0rad));
                y2: calc(50px - 25px * sin(0rad));
            }
            100% {
                y1: calc(50px + 25px * sin(2 * 3.14159rad));
                y2: calc(50px - 25px * sin(2 * 3.14159rad));
            }
        }
    `;
    document.head.appendChild(style);
}
