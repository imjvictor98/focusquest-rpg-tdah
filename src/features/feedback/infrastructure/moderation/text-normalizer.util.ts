export function normalizeText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const LEET_SPEAK_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
  '!': 'i',
};

export function deLeetSpeak(normalizedInput: string): string {
  return normalizedInput.replace(/[013457@$!]/g, (char) => LEET_SPEAK_MAP[char] ?? char);
}

export function collapseRepeatedChars(input: string, keepDouble = false): string {
  const replacement = keepDouble ? '$1$1' : '$1';
  return input.replace(/(.)\1{2,}/g, replacement);
}

export function extractWords(normalizedText: string): string[] {
  return normalizedText
    .split(/[^a-z0-9]+/)
    .map((word) => word.trim())
    .filter(Boolean);
}

export function extractMeaningfulWords(normalizedText: string): string[] {
  return extractWords(normalizedText).filter((word) => /[a-z]{2,}/.test(word));
}

export function buildCanonicalHashSource(title: string, description: string): string {
  return normalizeText(`${title} ${description}`);
}

export function computeJaccardSimilarity(textA: string, textB: string): number {
  const tokensA = new Set(extractWords(normalizeText(textA)).filter((w) => w.length >= 2));
  const tokensB = new Set(extractWords(normalizeText(textB)).filter((w) => w.length >= 2));

  if (tokensA.size === 0 && tokensB.size === 0) {
    return 0;
  }

  let intersectionSize = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) {
      intersectionSize += 1;
    }
  }

  const unionSize = tokensA.size + tokensB.size - intersectionSize;
  return unionSize === 0 ? 0 : intersectionSize / unionSize;
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
