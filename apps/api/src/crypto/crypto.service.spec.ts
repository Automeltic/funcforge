import { CryptoService } from './crypto.service';

describe('CryptoService', () => {
  let service: CryptoService;

  beforeAll(() => {
    process.env.ENCRYPTION_KEY =
      '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    service = new CryptoService();
  });

  it('encrypts and decrypts a string round-trip', () => {
    const plain = '{"accessKeyId":"AKIA","secretAccessKey":"shhh"}';
    const encrypted = service.encrypt(plain);
    expect(encrypted).not.toBe(plain);
    expect(encrypted.split(':').length).toBe(3);
    const decrypted = service.decrypt(encrypted);
    expect(decrypted).toBe(plain);
  });

  it('produces different ciphertexts for same plaintext (random IV)', () => {
    const a = service.encrypt('same');
    const b = service.encrypt('same');
    expect(a).not.toBe(b);
  });

  it('throws on tampered payload', () => {
    const encrypted = service.encrypt('secret');
    const [, tag, data] = encrypted.split(':');
    const tampered = `aaaa:${tag}:${data}`;
    expect(() => service.decrypt(tampered)).toThrow();
  });
});