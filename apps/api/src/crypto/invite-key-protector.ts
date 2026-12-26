import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";

const INVITE_CIPHER_ALGORITHM = "aes-256-gcm";
const INVITE_CIPHER_IV_BYTES = 12;
const INVITE_LOOKUP_ALGORITHM = "sha256";

export type StoredInviteKey = {
  lookupHash: string | null;
  cipher: string | null;
};

export class InviteKeyProtector {
  constructor(private readonly secret: string) {}

  lookupHash(inviteKey: string): string {
    return createHmac(INVITE_LOOKUP_ALGORITHM, this.secret).update(inviteKey).digest("hex");
  }

  encrypt(inviteKey: string): string {
    const iv = randomBytes(INVITE_CIPHER_IV_BYTES);
    const cipher = createCipheriv(INVITE_CIPHER_ALGORITHM, this.encryptionKey(), iv);
    const encrypted = Buffer.concat([cipher.update(inviteKey, "utf8"), cipher.final()]);
    return `${iv.toString("hex")}:${cipher.getAuthTag().toString("hex")}:${encrypted.toString("hex")}`;
  }

  decrypt(cipherText: string): string {
    try {
      return this.decryptCipherText(cipherText);
    } catch (error) {
      throw new Error("Invite key cipher could not be decrypted", { cause: error });
    }
  }

  reveal(stored: StoredInviteKey): string | null {
    if (stored.cipher) {
      return this.decrypt(stored.cipher);
    }
    return stored.lookupHash;
  }

  isLegacyPlaintext(stored: StoredInviteKey): boolean {
    return stored.cipher === null && stored.lookupHash !== null;
  }

  private decryptCipherText(cipherText: string): string {
    const [ivHex, tagHex, encryptedHex] = cipherText.split(":");
    if (!ivHex || !tagHex || !encryptedHex) {
      throw new Error("Invite key cipher is malformed");
    }

    const decipher = createDecipheriv(
      INVITE_CIPHER_ALGORITHM,
      this.encryptionKey(),
      Buffer.from(ivHex, "hex"),
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    return Buffer.concat([
      decipher.update(Buffer.from(encryptedHex, "hex")),
      decipher.final(),
    ]).toString("utf8");
  }

  private encryptionKey(): Buffer {
    return createHash(INVITE_LOOKUP_ALGORITHM).update(this.secret).digest();
  }
}
