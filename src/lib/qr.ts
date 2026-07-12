import QRCode from 'qrcode';

export async function generateQRCodeDataURL(text: string, size: number = 256): Promise<string> {
  return QRCode.toDataURL(text, {
    width: size,
    margin: 2,
    color: { dark: '#0f172a', light: '#ffffff' },
    errorCorrectionLevel: 'M',
  });
}

export async function generateQRCodeSVG(text: string, size: number = 256): Promise<string> {
  return QRCode.toString(text, {
    type: 'svg',
    width: size,
    margin: 2,
    color: { dark: '#0f172a', light: '#ffffff' },
    errorCorrectionLevel: 'M',
  });
}

export function getPublicAssetUrl(code: string): string {
  const base = window.location.origin;
  return `${base}/#/public/${encodeURIComponent(code)}`;
}
