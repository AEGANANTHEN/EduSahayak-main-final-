import "https://esm.sh/regenerator-runtime@0.14.1/runtime.js";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { PDFDocument, rgb, StandardFonts } from "https://esm.sh/pdf-lib@1.17.1";
import fontkit from "https://esm.sh/@pdf-lib/fontkit@1.1.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Direct TTF URLs from GitHub (google/fonts repo – static builds)
const FONT_URLS: Record<string, string[]> = {
  hindi: [
    "https://raw.githubusercontent.com/google/fonts/main/ofl/notosansdevanagari/NotoSansDevanagari%5Bwdth%2Cwght%5D.ttf",
    "https://raw.githubusercontent.com/googlefonts/noto-fonts/main/hinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Regular.ttf",
  ],
  marathi: [
    "https://raw.githubusercontent.com/google/fonts/main/ofl/notosansdevanagari/NotoSansDevanagari%5Bwdth%2Cwght%5D.ttf",
    "https://raw.githubusercontent.com/googlefonts/noto-fonts/main/hinted/ttf/NotoSansDevanagari/NotoSansDevanagari-Regular.ttf",
  ],
  tamil: [
    "https://raw.githubusercontent.com/google/fonts/main/ofl/notosanstamil/NotoSansTamil%5Bwdth%2Cwght%5D.ttf",
    "https://raw.githubusercontent.com/googlefonts/noto-fonts/main/hinted/ttf/NotoSansTamil/NotoSansTamil-Regular.ttf",
  ],
  telugu: [
    "https://raw.githubusercontent.com/google/fonts/main/ofl/notosanstelugu/NotoSansTelugu%5Bwdth%2Cwght%5D.ttf",
    "https://raw.githubusercontent.com/googlefonts/noto-fonts/main/hinted/ttf/NotoSansTelugu/NotoSansTelugu-Regular.ttf",
  ],
  kannada: [
    "https://raw.githubusercontent.com/google/fonts/main/ofl/notosanskannada/NotoSansKannada%5Bwdth%2Cwght%5D.ttf",
    "https://raw.githubusercontent.com/googlefonts/noto-fonts/main/hinted/ttf/NotoSansKannada/NotoSansKannada-Regular.ttf",
  ],
  malayalam: [
    "https://raw.githubusercontent.com/google/fonts/main/ofl/notosansmalayalam/NotoSansMalayalam%5Bwdth%2Cwght%5D.ttf",
    "https://raw.githubusercontent.com/googlefonts/noto-fonts/main/hinted/ttf/NotoSansMalayalam/NotoSansMalayalam-Regular.ttf",
  ],
  bengali: [
    "https://raw.githubusercontent.com/google/fonts/main/ofl/notosansbengali/NotoSansBengali%5Bwdth%2Cwght%5D.ttf",
    "https://raw.githubusercontent.com/googlefonts/noto-fonts/main/hinted/ttf/NotoSansBengali/NotoSansBengali-Regular.ttf",
  ],
  gujarati: [
    "https://raw.githubusercontent.com/google/fonts/main/ofl/notosansgujarati/NotoSansGujarati%5Bwdth%2Cwght%5D.ttf",
    "https://raw.githubusercontent.com/googlefonts/noto-fonts/main/hinted/ttf/NotoSansGujarati/NotoSansGujarati-Regular.ttf",
  ],
  punjabi: [
    "https://raw.githubusercontent.com/google/fonts/main/ofl/notosansgurmukhi/NotoSansGurmukhi%5Bwdth%2Cwght%5D.ttf",
    "https://raw.githubusercontent.com/googlefonts/noto-fonts/main/hinted/ttf/NotoSansGurmukhi/NotoSansGurmukhi-Regular.ttf",
  ],
  odia: [
    "https://raw.githubusercontent.com/google/fonts/main/ofl/notosansoriya/NotoSansOriya%5Bwdth%2Cwght%5D.ttf",
    "https://raw.githubusercontent.com/googlefonts/noto-fonts/main/hinted/ttf/NotoSansOriya/NotoSansOriya-Regular.ttf",
  ],
  urdu: [
    "https://raw.githubusercontent.com/google/fonts/main/ofl/notonastaliqurdu/NotoNastaliqUrdu%5Bwght%5D.ttf",
  ],
  english: [
    "https://raw.githubusercontent.com/google/fonts/main/ofl/notosans/NotoSans%5Bital%2Cwdth%2Cwght%5D.ttf",
  ],
};

// Fallback: try Google Fonts CSS API with old User-Agent for TTF/WOFF
const LANG_FONT_FAMILY: Record<string, string> = {
  hindi: "Noto+Sans+Devanagari",
  marathi: "Noto+Sans+Devanagari",
  tamil: "Noto+Sans+Tamil",
  telugu: "Noto+Sans+Telugu",
  kannada: "Noto+Sans+Kannada",
  malayalam: "Noto+Sans+Malayalam",
  bengali: "Noto+Sans+Bengali",
  gujarati: "Noto+Sans+Gujarati",
  punjabi: "Noto+Sans+Gurmukhi",
  odia: "Noto+Sans+Oriya",
  urdu: "Noto+Nastaliq+Urdu",
  english: "Noto+Sans",
};

async function fetchFontFromCSS(language: string): Promise<ArrayBuffer> {
  const family = LANG_FONT_FAMILY[language] || "Noto+Sans";
  // Try multiple User-Agents to get TTF or WOFF (not WOFF2)
  const userAgents = [
    // IE11 → gets WOFF format (fontkit supports WOFF)
    "Mozilla/5.0 (Windows NT 6.3; Trident/7.0; rv:11.0) like Gecko",
    // Old Android → gets TTF
    "Mozilla/5.0 (Linux; U; Android 4.0; en-us) AppleWebKit/534.30 (KHTML, like Gecko) Version/4.0 Mobile Safari/534.30",
  ];

  for (const ua of userAgents) {
    try {
      const cssRes = await fetch(
        `https://fonts.googleapis.com/css2?family=${family}:wght@400`,
        { headers: { "User-Agent": ua } },
      );
      const css = await cssRes.text();
      const match = css.match(/url\(([^)]+)\)/);
      if (!match) continue;
      const fontUrl = match[1].replace(/['"]/g, "");
      console.log(`Font CSS resolved URL: ${fontUrl}`);
      const fontRes = await fetch(fontUrl);
      if (fontRes.ok) return fontRes.arrayBuffer();
    } catch (e) {
      console.warn(`CSS font fetch failed with UA: ${ua}`, e.message);
    }
  }
  throw new Error("All CSS font fetch attempts failed");
}

async function fetchFont(language: string): Promise<ArrayBuffer> {
  const lang = language.toLowerCase();

  // Strategy 1: Direct GitHub URLs
  const urls = FONT_URLS[lang] || FONT_URLS["english"];
  for (const url of urls) {
    try {
      console.log(`Trying font URL: ${url}`);
      const res = await fetch(url);
      if (res.ok) {
        const buf = await res.arrayBuffer();
        if (buf.byteLength > 1000) {
          console.log(`Font loaded: ${buf.byteLength} bytes from ${url}`);
          return buf;
        }
      }
    } catch (e) {
      console.warn(`Font URL failed: ${url}`, e.message);
    }
  }

  // Strategy 2: Google Fonts CSS API
  try {
    console.log(`Trying Google Fonts CSS for: ${lang}`);
    return await fetchFontFromCSS(lang);
  } catch (e) {
    console.warn(`CSS font approach failed for ${lang}:`, e.message);
  }

  throw new Error(`No font found for language: ${lang}`);
}

function stripMarkdown(text: string): string {
  return text
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^[-*]\s+/gm, "• ")
    .replace(/^\d+\.\s+/gm, (m) => m);
}

function wrapText(
  text: string,
  font: any,
  fontSize: number,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  const paragraphs = text.split("\n");

  for (const para of paragraphs) {
    if (para.trim() === "") {
      lines.push("");
      continue;
    }

    // For scripts that may not split well on spaces, also try character-level wrapping
    const words = para.split(/\s+/).filter(Boolean);
    let currentLine = "";

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      try {
        const width = font.widthOfTextAtSize(testLine, fontSize);
        if (width > maxWidth && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      } catch {
        // If measurement fails, try adding character by character
        if (!currentLine) {
          // Force add the word even if it can't be measured
          currentLine = word;
        } else {
          lines.push(currentLine);
          currentLine = word;
        }
      }
    }
    if (currentLine) lines.push(currentLine);
  }
  return lines;
}

serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    if (!id)
      return new Response("Missing id", { status: 400, headers: corsHeaders });

    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data, error } = await sb
      .from("generated_contents")
      .select(
        "title, topic, content, content_type, language, grades, created_at",
      )
      .eq("id", id)
      .maybeSingle();

    if (error || !data) {
      return new Response("Content not found", {
        status: 404,
        headers: corsHeaders,
      });
    }

    const title = data.title || data.topic || "Content";
    const lang = (data.language || "english").toLowerCase();

    // Create PDF
    const pdfDoc = await PDFDocument.create();
    pdfDoc.registerFontkit(fontkit);

    // Load font with detailed logging
    let font: any;
    let fontLoaded = false;
    try {
      const fontBytes = await fetchFont(lang);
      font = await pdfDoc.embedFont(fontBytes);
      fontLoaded = true;
      console.log(`Successfully embedded font for: ${lang}`);
    } catch (e) {
      console.error(`Font embedding failed for ${lang}:`, e.message);
      // Try English Noto Sans as secondary fallback
      try {
        const enBytes = await fetchFont("english");
        font = await pdfDoc.embedFont(enBytes);
        fontLoaded = true;
        console.log("Fell back to English Noto Sans");
      } catch {
        console.error("All font loading failed, using Helvetica");
        font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      }
    }

    // Page constants (A4)
    const PAGE_W = 595.28;
    const PAGE_H = 841.89;
    const MARGIN = 50;
    const MAX_W = PAGE_W - 2 * MARGIN;
    const FONT_SIZE = 11;
    const TITLE_SIZE = 18;
    const META_SIZE = 9;
    const LINE_H = FONT_SIZE * 1.7;

    let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
    let y = PAGE_H - MARGIN;

    // Draw title
    const safeDrawText = (
      pg: any,
      text: string,
      opts: any,
    ) => {
      try {
        pg.drawText(text, opts);
        return true;
      } catch (e) {
        console.warn(`drawText failed for "${text.slice(0, 30)}...": ${e.message}`);
        return false;
      }
    };

    safeDrawText(page, title, {
      x: MARGIN,
      y: y - TITLE_SIZE,
      size: TITLE_SIZE,
      font,
      color: rgb(0.12, 0.1, 0.3),
    });
    y -= TITLE_SIZE + 12;

    // Metadata
    const metaParts = [
      data.content_type.replace("-", " ").toUpperCase(),
      data.language,
      ...(data.grades?.map((g: string) => `Grade ${g}`) || []),
      new Date(data.created_at).toLocaleDateString(),
    ];
    safeDrawText(page, metaParts.join("  |  "), {
      x: MARGIN,
      y,
      size: META_SIZE,
      font,
      color: rgb(0.45, 0.45, 0.45),
    });
    y -= 18;

    // Divider
    page.drawLine({
      start: { x: MARGIN, y },
      end: { x: PAGE_W - MARGIN, y },
      thickness: 1.2,
      color: rgb(0.31, 0.27, 0.91),
    });
    y -= 24;

    // Body content — ensure ALL content is included
    const cleanContent = stripMarkdown(data.content);
    console.log(`Content length: ${cleanContent.length} characters`);

    const lines = wrapText(cleanContent, font, FONT_SIZE, MAX_W);
    console.log(`Wrapped into ${lines.length} lines`);

    let linesDrawn = 0;
    for (const line of lines) {
      if (y < MARGIN + 30) {
        page = pdfDoc.addPage([PAGE_W, PAGE_H]);
        y = PAGE_H - MARGIN;
      }
      if (line === "") {
        y -= LINE_H * 0.5;
        continue;
      }
      if (
        safeDrawText(page, line, {
          x: MARGIN,
          y,
          size: FONT_SIZE,
          font,
          color: rgb(0.1, 0.1, 0.1),
        })
      ) {
        linesDrawn++;
      }
      y -= LINE_H;
    }

    console.log(
      `PDF generated: ${pdfDoc.getPageCount()} pages, ${linesDrawn}/${lines.length} lines drawn`,
    );

    pdfDoc.setTitle(title);
    pdfDoc.setCreationDate(new Date(data.created_at));

    const pdfBytes = await pdfDoc.save();

    return new Response(pdfBytes, {
      headers: {
        ...corsHeaders,
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(title)}.pdf"`,
      },
    });
  } catch (e) {
    console.error("content-file error:", e);
    return new Response("Server error", { status: 500, headers: corsHeaders });
  }
});
