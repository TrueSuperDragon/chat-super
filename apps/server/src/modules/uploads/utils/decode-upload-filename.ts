const mojibakePattern = /(?:Ã.|Â.|æ.|å.|ç.|ä.|é.|è.|ê.|ë.|ö.|ü.|Œ|œ|�)/;

const looksLikeUtf8Mojibake = (fileName: string): boolean => mojibakePattern.test(fileName);

export const decodeUploadFileName = (originalName: string): string => {
  const normalizedOriginalName = originalName.normalize('NFC');
  if (!looksLikeUtf8Mojibake(normalizedOriginalName)) {
    return normalizedOriginalName;
  }

  try {
    const decodedName = Buffer.from(normalizedOriginalName, 'latin1').toString('utf8').normalize('NFC');
    return decodedName.includes('\uFFFD') ? normalizedOriginalName : decodedName;
  } catch {
    return normalizedOriginalName;
  }
};
