import { IContentHasher } from '../../../../src/features/feedback/domain/interfaces/content-hasher.interface';
import { sha256Hex } from '../../_lib/crypto';

export class Sha256ContentHasher implements IContentHasher {
  public hash(normalizedText: string): string {
    return sha256Hex(normalizedText);
  }
}
