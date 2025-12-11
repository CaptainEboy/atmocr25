import * as FileSystem from "expo-file-system/legacy";

interface OCRResult {
  cardNumber: string;
  expiryDate: string;
  cardholderName: string;
  cvv?: string;
}

const OCR_API_URL = "https://api.ocr.space/parse/image";
const MAX_RETRIES = 3;
const RETRY_DELAY = 1500;

export async function extractCardDetails(
  imageUri: string
): Promise<Partial<OCRResult>> {
  console.log("📸 Starting OCR extraction...");
  console.log("📁 Image URI:", imageUri);

  try {
    console.log("🔄 Converting image to base64...");
    const base64Data = await FileSystem.readAsStringAsync(imageUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    console.log("📦 Base64 size:", base64Data.length + " chars");

    const formData = new FormData();
    formData.append("apikey", "");
    formData.append("language", "eng");
    formData.append("OCREngine", "2");
    formData.append("scale", "true");
    formData.append("detectOrientation", "true");
    formData.append("isOverlayRequired", "true");
    formData.append("base64Image", `data:image/jpeg;base64,${base64Data}`);

    console.log("🚀 Sending OCR request...");

    return await fetchWithRetry(OCR_API_URL, formData, MAX_RETRIES);
  } catch (error: any) {
    console.error("❌ Fatal OCR Error:", error.message || error);
    return {};
  }
}

/* ============================================================
   FETCH WITH RETRY + LOGGING
============================================================ */
async function fetchWithRetry(
  url: string,
  formData: FormData,
  retriesLeft: number
): Promise<Partial<OCRResult>> {
  try {
    console.log(`🌐 Attempt OCR request (Retries left: ${retriesLeft})`);

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "multipart/form-data" },
      body: formData,
    });

    console.log("📥 HTTP Status:", response.status);

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();

    console.log("📄 OCR SPACE RAW RESPONSE:");
    console.log(JSON.stringify(data, null, 2));

    // OCR-Space returned an internal error
    if (data.IsErroredOnProcessing) {
      console.error("❌ OCR.space processing error:", data.ErrorMessage);
      return {};
    }

    // Extract text (with fallback)
    const extractedText = extractTextFromResponse(data);

    if (!extractedText) {
      console.warn("⚠️ No text extracted after all fallbacks.");
      return {};
    }

    console.log("🔤 Extracted OCR Text:");
    console.log(extractedText);

    const result = parseCardText(extractedText);

    console.log("💳 Parsed card details:", result);

    return result;
  } catch (error: any) {
    console.error("❌ OCR REQUEST ERROR:", error.message);

    if (retriesLeft > 0) {
      console.log("⏳ Retrying in 1.5s...");
      await delay(RETRY_DELAY);
      return fetchWithRetry(url, formData, retriesLeft - 1);
    }

    console.error("🔥 OCR failed after maximum retries.");
    return {};
  }
}

/* ============================================================
   TEXT EXTRACTION (WITH LOGGING)
============================================================ */
function extractTextFromResponse(data: any): string {
  console.log("🔍 Checking ParsedText...");

  const parsed = data?.ParsedResults?.[0]?.ParsedText;
  if (parsed && parsed.trim().length > 0) {
    console.log("✅ ParsedText found.");
    return parsed;
  }

  console.log("❌ ParsedText empty. Checking TextOverlay fallback...");

  const lines = data?.ParsedResults?.[0]?.TextOverlay?.Lines;
  if (lines?.length > 0) {
    console.log(`🔍 Found ${lines.length} overlay lines. Merging text...`);

    const merged = lines
      .map((line: any) =>
        line.Words.map((w: any) => w.WordText).join(" ")
      )
      .join("\n");

    if (merged.trim().length > 0) {
      console.log("✅ Fallback overlay text found.");
      return merged;
    }
  }

  console.log("❌ No fallback overlay text.");
  return "";
}

/* ============================================================
   UTIL
============================================================ */
function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ============================================================
   CARD PARSER (WITH LOGGING)
============================================================ */
function parseCardText(text: string): Partial<OCRResult> {
  console.log("🔎 Parsing card text...");

  const result: Partial<OCRResult> = {};
  const cleanedText = text.replace(/\n/g, " ");

  // CARD NUMBER
  const cardNumberMatch = cleanedText.match(
    /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/
  );
  if (cardNumberMatch) {
    result.cardNumber = cardNumberMatch[0].replace(/[\s-]/g, "");
    console.log("💳 Card Number:", result.cardNumber);
  } else {
    console.warn("⚠️ No card number detected.");
  }

  // EXPIRY DATE
  const expiryMatch = cleanedText.match(
    /\b(0?[1-9]|1[0-2])[\/\s-](\d{2}|\d{4})\b/
  );
  if (expiryMatch) {
    const month = expiryMatch[1].padStart(2, "0");
    const year =
      expiryMatch[2].length === 4
        ? expiryMatch[2].slice(-2)
        : expiryMatch[2];
    result.expiryDate = `${month}/${year}`;
    console.log("📅 Expiry Date:", result.expiryDate);
  } else {
    console.warn("⚠️ No expiry date detected.");
  }

  // CARDHOLDER NAME
  const nameMatch = cleanedText.match(/\b[A-Z]{2,}(?:\s+[A-Z]{2,})+\b/);
  if (nameMatch) {
    result.cardholderName = nameMatch[0];
    console.log("👤 Name:", result.cardholderName);
  } else {
    console.warn("⚠️ No cardholder name detected.");
  }

  return result;
}
