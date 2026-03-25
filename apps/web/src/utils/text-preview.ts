import { detect } from 'jschardet';

const mojibakePattern = /(?:Ã.|Â.|æ.|å.|ç.|ä.|é.|è.|ê.|ë.|ö.|ü|ð|Ÿ|�)/g;
const chinesePattern = /[\u3400-\u9fff]/g;
const commonChinesePattern = /[的一是在不了有人这中大为上个国我以要他时来用们生到作地于出就分对成会可主发年动同工也能下过子说产种面而方后多定行学法所民得经之进着等部度家电力里如水化高自二理起小物现实加量都两体制机当使点从业本去把性好应开它合还因由其些然前外天政四日那社义事平形相全表间样与关各重新线内数正心反你明看原又么利比或但质气第向道命此变条只没结解问意建月公无系军很情者最立代想已通并提直题党程展五果料象员革位入常文总次品式活设及管特件长求老头基资边流路级少图山统接知较将组见计别她手角期根论运农指几九区强放决西被干做必战先回则任取据处理世车系给总次品式活设及管特件长求老头基资边流路级少图山统接知较将组见计别她手角期根论运农指几九区强放决西被干做必战先回则任取据处]/g;
const controlPattern = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;

const markdownExtensions = new Set(['md', 'markdown']);

const normalizeCharset = (charset: string | null): string | null => {
  if (!charset) {
    return null;
  }

  const normalizedCharset = charset.trim().toLowerCase();

  if (normalizedCharset === 'utf8') {
    return 'utf-8';
  }

  if (normalizedCharset === 'gb2312' || normalizedCharset === 'gb_2312-80') {
    return 'gb18030';
  }

  if (normalizedCharset === 'cp936') {
    return 'gbk';
  }

  if (normalizedCharset === 'ascii' || normalizedCharset === 'us-ascii') {
    return 'utf-8';
  }

  if (normalizedCharset === 'utf-16' || normalizedCharset === 'utf16') {
    return 'utf-16le';
  }

  if (normalizedCharset === 'utf-16be' || normalizedCharset === 'utf16be') {
    return 'utf-16be';
  }

  return normalizedCharset;
};

const detectBomCharset = (buffer: Uint8Array): string | null => {
  if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    return 'utf-8';
  }

  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe) {
    return 'utf-16le';
  }

  if (buffer.length >= 2 && buffer[0] === 0xfe && buffer[1] === 0xff) {
    return 'utf-16be';
  }

  return null;
};

const arrayBufferToBinaryString = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let result = '';

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    result += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }

  return result;
};

const detectCharsetFromContent = (buffer: ArrayBuffer): string | null => {
  const detectedEncoding = detect(arrayBufferToBinaryString(buffer), {
    minimumThreshold: 0.2,
    detectEncodings: ['UTF-8', 'GB2312', 'Big5', 'UTF-16LE'],
  }).encoding;

  return normalizeCharset(detectedEncoding ?? null);
};

const getCharsetCandidates = (charsetHint: string | null): string[] => {
  const candidates = [
    normalizeCharset(charsetHint),
    'utf-8',
    'gb18030',
    'gbk',
    'utf-16le',
    'big5',
  ].filter((value): value is string => Boolean(value));

  return Array.from(new Set(candidates));
};

const scoreDecodedText = (content: string): number => {
  const replacementCount = content.match(/\uFFFD/g)?.length ?? 0;
  const mojibakeCount = content.match(mojibakePattern)?.length ?? 0;
  const chineseCount = content.match(chinesePattern)?.length ?? 0;
  const commonChineseCount = content.match(commonChinesePattern)?.length ?? 0;
  const controlCount = content.match(controlPattern)?.length ?? 0;
  const printableRatio = content.length > 0 ? (content.replace(controlPattern, '').length / content.length) : 0;
  const commonChineseRatio = chineseCount > 0 ? commonChineseCount / chineseCount : 0;

  let score = 0;
  score += chineseCount * 3;
  score += commonChineseCount * 14;
  score -= replacementCount * 24;
  score -= mojibakeCount * 10;
  score -= controlCount * 18;
  score += printableRatio * 8;

  if (chineseCount > 0 && commonChineseRatio < 0.05) {
    score -= chineseCount * 4;
  }

  if (chineseCount > 8 && commonChineseRatio < 0.02) {
    score -= 60;
  }

  if (content.trim().length === 0) {
    score -= 5;
  }

  if (/^[\x00-\x7F\s]*$/.test(content)) {
    score += 3;
  }

  return score;
};

const decodeWithCharset = (buffer: ArrayBuffer, charset: string): string | null => {
  try {
    return new TextDecoder(charset).decode(buffer);
  } catch {
    return null;
  }
};

export const parseCharsetFromContentType = (contentType: string | null): string | null => {
  if (!contentType) {
    return null;
  }

  const matchedCharset = contentType.match(/charset=([^;]+)/i)?.[1] ?? null;
  return normalizeCharset(matchedCharset);
};

export const decodePreviewText = (buffer: ArrayBuffer, charsetHint: string | null): string => {
  const bomCharset = detectBomCharset(new Uint8Array(buffer));
  if (bomCharset) {
    return decodeWithCharset(buffer, bomCharset) ?? '';
  }

  const detectedCharset = detectCharsetFromContent(buffer);
  const candidates = getCharsetCandidates(charsetHint);
  if (detectedCharset) {
    candidates.unshift(detectedCharset);
  }

  let bestDecodedText = '';
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const charset of candidates) {
    const decodedText = decodeWithCharset(buffer, charset);
    if (decodedText === null) {
      continue;
    }

    const score = scoreDecodedText(decodedText);
    if (score > bestScore) {
      bestDecodedText = decodedText;
      bestScore = score;
    }
  }

  return bestDecodedText;
};

export const isMarkdownFileName = (fileName: string): boolean => {
  const extension = fileName.split('.').at(-1)?.toLowerCase() ?? '';
  return markdownExtensions.has(extension);
};
