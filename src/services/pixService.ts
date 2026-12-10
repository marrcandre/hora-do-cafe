import QRCode from "qrcode";

export const PIX_KEY = "marcoandre@gmail.com";
export const PIX_MERCHANT_NAME = "MARCO ANDRE MENDES";
export const PIX_CITY = "JOINVILLE";

function tlv(id: string, value: string): string {
  return id + String(value.length).padStart(2, "0") + value;
}

/** CRC16-CCITT-FALSE used by the Brazilian Pix BR Code payload. */
export function crc16(value: string): string {
  let crc = 0xffff;
  for (const character of value) {
    crc ^= character.charCodeAt(0) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function buildPixPayload(): string {
  const merchantAccount = tlv("00", "BR.GOV.BCB.PIX") + tlv("01", PIX_KEY);
  const payload =
    tlv("00", "01") +
    tlv("26", merchantAccount) +
    tlv("52", "0000") +
    tlv("53", "986") +
    tlv("58", "BR") +
    tlv("59", PIX_MERCHANT_NAME) +
    tlv("60", PIX_CITY) +
    tlv("62", tlv("05", "***")) +
    "6304";
  return payload + crc16(payload);
}

export function generatePixQrDataUrl(): Promise<string> {
  return QRCode.toDataURL(buildPixPayload(), {
    width: 220,
    margin: 2,
    color: { dark: "#392a21", light: "#ffffff" },
    errorCorrectionLevel: "M",
  });
}
