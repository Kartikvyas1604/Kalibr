/**
 * WebAuthn secp256r1 Hardware Passkey & Canonical 128-Byte Intent Encoder
 * Responsibility: Implements browser WebAuthn P-256 registration/signing,
 * ASN.1 DER -> Low-S 64-byte normalization, and 128-byte co-sign intent encoding
 * per agent/AGENTS.md Section 4.2 & 4.3.
 */

export const P256_N =
  0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
export const P256_HALF_N =
  0x7fffffff800000007fffffffffffffffde737d56d38bcf4279dce5617e3192a8n;

export const CANONICAL_INTENT_LEN = 128;

export interface CoSignIntentInput {
  vaultPubkey: string;
  targetMint: string;
  quoteMint: string;
  amountInBaseUnits: bigint;
  minOutBaseUnits: bigint;
  nonce: bigint;
  expiresAtTs: bigint;
}

export interface PasskeyCredentialResult {
  credentialId: string;
  compressedPubkey33Hex: string;
  compressedPubkeyBytes: Uint8Array;
  rpId: string;
  createdAtIso: string;
}

export interface PasskeyAssertionResult {
  credentialId: string;
  intentHashHex: string;
  lowSSignature64Hex: string;
  signedPayloadHex: string;
  authenticatorFlags: {
    userPresent: boolean;
    userVerified: boolean;
  };
  clientDataJson: string;
}

function bigIntToFixed32(value: bigint): Uint8Array {
  const hex = value.toString(16).padStart(64, "0");
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToBigInt(bytes: Uint8Array): bigint {
  let result = 0n;
  for (const byte of bytes) {
    result = (result << 8n) | BigInt(byte);
  }
  return result;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function fromBase64Url(input: string): Uint8Array {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + pad);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

/** Deterministic 32-byte label/pubkey encoding for canonical 128B buffer preview. */
async function labelToFixed32Bytes(value: string): Promise<Uint8Array> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return new Uint8Array(digest);
}

/** Encodes a trade intent into the canonical 128-byte little-endian buffer. */
export async function encodeCanonicalIntent128(
  input: CoSignIntentInput
): Promise<Uint8Array> {
  const out = new Uint8Array(CANONICAL_INTENT_LEN);
  const view = new DataView(out.buffer);

  const [vaultBytes, targetBytes, quoteBytes] = await Promise.all([
    labelToFixed32Bytes(input.vaultPubkey),
    labelToFixed32Bytes(input.targetMint),
    labelToFixed32Bytes(input.quoteMint),
  ]);

  out.set(vaultBytes, 0);
  out.set(targetBytes, 32);
  out.set(quoteBytes, 64);
  view.setBigUint64(96, input.amountInBaseUnits, true);
  view.setBigUint64(104, input.minOutBaseUnits, true);
  view.setBigUint64(112, input.nonce, true);
  view.setBigInt64(120, input.expiresAtTs, true);

  return out;
}

/** Computes SHA-256 digest of a byte slice using WebCrypto. */
export async function sha256Bytes(data: Uint8Array): Promise<Uint8Array> {
  const copy = new Uint8Array(data.length);
  copy.set(data);
  const digest = await crypto.subtle.digest("SHA-256", copy);
  return new Uint8Array(digest);
}

/** Converts WebAuthn ASN.1 DER ECDSA signature into Solana Secp256r1 low-S 64-byte raw (r || s). */
export function derToLowSRaw64(der: Uint8Array): Uint8Array {
  if (der.length < 8 || der[0] !== 0x30) {
    throw new Error("INVALID_DER_SEQUENCE");
  }
  let idx = 2;
  if (der[idx] !== 0x02) {
    throw new Error("INVALID_DER_R_TAG");
  }
  const rLen = der[idx + 1];
  if (rLen === undefined) {
    throw new Error("INVALID_DER_R_LEN");
  }
  const rBytes = der.slice(idx + 2, idx + 2 + rLen);
  idx += 2 + rLen;

  if (der[idx] !== 0x02) {
    throw new Error("INVALID_DER_S_TAG");
  }
  const sLen = der[idx + 1];
  if (sLen === undefined) {
    throw new Error("INVALID_DER_S_LEN");
  }
  const sBytes = der.slice(idx + 2, idx + 2 + sLen);

  const r = bytesToBigInt(rBytes);
  let s = bytesToBigInt(sBytes);
  if (s > P256_HALF_N) {
    s = P256_N - s;
  }

  const out = new Uint8Array(64);
  out.set(bigIntToFixed32(r), 0);
  out.set(bigIntToFixed32(s), 32);
  return out;
}

/** Compresses uncompressed 65-byte (0x04 || x || y) P-256 public key into 33-byte SEC1 format. */
export function compressP256Pubkey(uncompressed65: Uint8Array): Uint8Array {
  const firstByte = uncompressed65[0];
  const yLastByte = uncompressed65[64];
  if (uncompressed65.length !== 65 || firstByte !== 0x04 || yLastByte === undefined) {
    throw new Error("INVALID_UNCOMPRESSED_P256_KEY");
  }
  const x = uncompressed65.slice(1, 33);
  const prefix = (yLastByte & 1) === 1 ? 0x03 : 0x02;
  const out = new Uint8Array(33);
  out[0] = prefix;
  out.set(x, 1);
  return out;
}

/** Checks whether browser WebAuthn hardware passkeys are supported in this environment. */
export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof navigator.credentials !== "undefined"
  );
}

/**
 * Registers a real hardware-backed ES256 (P-256) WebAuthn Passkey and compresses
 * its SPKI public key into the 33-byte SEC1 format expected by Aegis Vault.
 */
export async function registerPasskeyP256(
  ownerAddress: string
): Promise<PasskeyCredentialResult> {
  if (!isWebAuthnSupported()) {
    throw new Error("WebAuthn is not supported in this browser context.");
  }

  const challenge = new Uint8Array(32);
  crypto.getRandomValues(challenge);
  const userId = await labelToFixed32Bytes(ownerAddress);
  const userIdCopy = new Uint8Array(userId.length);
  userIdCopy.set(userId);

  const rpId = window.location.hostname;

  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: {
        name: "Aegis Terminal (KALIBR-1)",
        id: rpId,
      },
      user: {
        id: userIdCopy,
        name: ownerAddress,
        displayName: `Aegis Vault (${ownerAddress.slice(0, 6)})`,
      },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }],
      authenticatorSelection: {
        userVerification: "required",
        residentKey: "preferred",
      },
      timeout: 60_000,
      attestation: "none",
    },
  })) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error("Passkey registration returned null.");
  }

  const response = credential.response as AuthenticatorAttestationResponse;
  const spkiBuffer = response.getPublicKey?.();
  if (!spkiBuffer) {
    throw new Error("Browser authenticator did not expose SPKI public key.");
  }

  const spkiBytes = new Uint8Array(spkiBuffer);
  // Standard P-256 SPKI header is 26 bytes followed by 65-byte uncompressed (0x04 || x || y)
  const uncompressed = spkiBytes.slice(spkiBytes.length - 65);
  const compressed = compressP256Pubkey(uncompressed);

  return {
    credentialId: credential.id,
    compressedPubkey33Hex: bytesToHex(compressed),
    compressedPubkeyBytes: compressed,
    rpId,
    createdAtIso: new Date().toISOString(),
  };
}

/**
 * Prompts the owner's FaceID / TouchID Passkey to sign sha256(raw_128_bytes)
 * and produces a Low-S 64-byte raw signature for Solana Secp256r1SigVerify.
 */
export async function signCosignIntentWithPasskey(
  credentialId: string,
  raw128Bytes: Uint8Array
): Promise<PasskeyAssertionResult> {
  if (!isWebAuthnSupported()) {
    throw new Error("WebAuthn is not supported in this browser context.");
  }

  const intentHash = await sha256Bytes(raw128Bytes);
  const challengeCopy = new Uint8Array(intentHash.length);
  challengeCopy.set(intentHash);
  const credIdBytes = fromBase64Url(credentialId);
  const credIdCopy = new Uint8Array(credIdBytes.length);
  credIdCopy.set(credIdBytes);

  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge: challengeCopy,
      allowCredentials: [
        {
          id: credIdCopy,
          type: "public-key",
        },
      ],
      userVerification: "required",
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;

  if (!assertion) {
    throw new Error("Passkey assertion returned null.");
  }

  const response = assertion.response as AuthenticatorAssertionResponse;
  const authData = new Uint8Array(response.authenticatorData);
  const clientDataBytes = new Uint8Array(response.clientDataJSON);
  const clientDataHash = await sha256Bytes(clientDataBytes);
  const lowSSig64 = derToLowSRaw64(new Uint8Array(response.signature));

  const signedPayload = new Uint8Array(authData.length + clientDataHash.length);
  signedPayload.set(authData, 0);
  signedPayload.set(clientDataHash, authData.length);

  const flagsByte = authData[32] ?? 0;
  const userPresent = (flagsByte & 0x01) !== 0;
  const userVerified = (flagsByte & 0x04) !== 0;

  return {
    credentialId: assertion.id,
    intentHashHex: bytesToHex(intentHash),
    lowSSignature64Hex: bytesToHex(lowSSig64),
    signedPayloadHex: bytesToHex(signedPayload),
    authenticatorFlags: { userPresent, userVerified },
    clientDataJson: new TextDecoder().decode(clientDataBytes),
  };
}
