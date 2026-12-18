import "server-only";
import QRCode from "qrcode";

/** An SVG QR code for a URL, sized by its container. */
export async function qrSvg(url: string, dark = "#064E3B"): Promise<string> {
  return QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark, light: "#FFFFFF" } });
}
