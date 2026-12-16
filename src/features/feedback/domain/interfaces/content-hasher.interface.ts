export interface IContentHasher {
  hash(normalizedText: string): string;
}
