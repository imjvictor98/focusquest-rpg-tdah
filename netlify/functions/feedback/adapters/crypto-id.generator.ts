import { IIdGenerator } from '../../../../src/features/feedback/domain/interfaces/id-generator.interface';
import { generateId } from '../../_lib/crypto';

export class CryptoIdGenerator implements IIdGenerator {
  public generate(): string {
    return generateId();
  }
}
