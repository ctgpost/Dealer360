/**
 * টাকার ইনপুট <-> integer paisa রূপান্তর ও IMEI যাচাই।
 * Floating point ব্যবহার করা হয় না: দশমিক string সরাসরি parse করা হয়।
 */

const BENGALI_DIGITS = "০১২৩৪৫৬৭৮৯";

export function normalizeDigits(value: string): string {
  return value.replace(/[০-৯]/g, (d) => String(BENGALI_DIGITS.indexOf(d)));
}

/**
 * "12500", "12,500.50", "১২৫০০" -> paisa (integer)।
 * ফাঁকা হলে null; ভুল ফরম্যাট/ঋণাত্মক হলে Error।
 */
export function parseTakaToPaisa(raw: string): number | null {
  const cleaned = normalizeDigits(raw).replace(/[,\s৳]/g, "").trim();
  if (cleaned === "") return null;
  if (cleaned.startsWith("-")) throw new Error("ঋণাত্মক টাকা দেওয়া যাবে না");
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) throw new Error("টাকার পরিমাণ সঠিকভাবে লিখুন (যেমন 12500 বা 12500.50)");
  const takaPart = Number(match[1]);
  const paisaPart = Number((match[2] ?? "").padEnd(2, "0") || "0");
  const paisa = takaPart * 100 + paisaPart;
  if (!Number.isSafeInteger(paisa)) throw new Error("টাকার পরিমাণ অতিরিক্ত বড়");
  return paisa;
}

/** paisa -> "৳১২,৫০০.৫০" ধরনের প্রদর্শন। */
export function formatPaisa(paisa: number): string {
  const sign = paisa < 0 ? "-" : "";
  const abs = Math.abs(paisa);
  const takaPart = Math.floor(abs / 100);
  const paisaPart = abs % 100;
  const takaText = takaPart.toLocaleString("bn-BD");
  const paisaText = String(paisaPart).padStart(2, "0").replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)]);
  return `${sign}৳${takaText}.${paisaText}`;
}

/** IMEI: ১৫ অঙ্ক ও Luhn check digit যাচাই। */
export function isValidImei(raw: string): boolean {
  const imei = normalizeDigits(raw).replace(/[\s-]/g, "");
  if (!/^\d{15}$/.test(imei)) return false;
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let digit = Number(imei[14 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}
