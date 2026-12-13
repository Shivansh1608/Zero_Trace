export function caesarShiftText(input: string, shift: number): string {
  const normalized = ((shift % 26) + 26) % 26;
  return input.replace(/[A-Za-z]/g, (char) => {
    const base = char >= 'a' && char <= 'z' ? 97 : 65;
    const code = char.charCodeAt(0) - base;
    return String.fromCharCode(((code + normalized) % 26) + base);
  });
}

export function caesarDecryptText(cipherText: string, shift: number): string {
  return caesarShiftText(cipherText, -shift);
}
