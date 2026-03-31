import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

  try {
    const { topic, language, grades, contentType, marks, questionFormats, audioBase64, files } = await req.json();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const languageMap: Record<string, string> = {
      hindi: "Hindi (हिन्दी)",
      bengali: "Bengali (বাংলা)",
      telugu: "Telugu (తెలుగు)",
      marathi: "Marathi (मराठी)",
      tamil: "Tamil (தமிழ்)",
      malayalam: "Malayalam (മലയാളം)",
      english: "English",
    };

    const contentTypeMap: Record<string, string> = {
      story: "an engaging educational story",
      worksheet: "a practice worksheet with questions and exercises",
      "lesson-plan": "a detailed lesson plan for teachers",
      activity: "a fun classroom activity with instructions",
      concept: "a clear concept explanation with examples, analogies, and key points",
    };

    const langName = languageMap[language] || language;
    const contentDesc = contentTypeMap[contentType] || "educational content";
    const gradeList = grades.join(", ");

    const systemPrompt = `You are an expert Indian education content creator. You create high-quality educational materials for Indian schools.

CRITICAL INSTRUCTION: You MUST write the ENTIRE output in ${langName}. Every word, title, instruction, question, and vocabulary must be in ${langName}. Do NOT use English at all (unless the selected language IS English).

Format the output nicely with markdown headings, bullet points, and sections.`;

    const formatMap: Record<string, string> = {
      mcq: "Multiple Choice Questions",
      "fill-blanks": "Fill in the Blanks",
      "true-false": "True or False",
      "short-answer": "Short Answer Questions",
      "long-answer": "Long Answer / Essay Questions",
      match: "Match the Following",
    };

    let worksheetInstructions = "";
    if (contentType === "worksheet" && marks?.length) {
      const marksList = (marks as string[]).sort((a: string, b: string) => Number(a) - Number(b)).join(", ");
      const formatsList = (questionFormats as string[])?.map((f: string) => formatMap[f] || f).join(", ") || "Mixed";
      worksheetInstructions = `
- Include sections for these mark categories: ${marksList} mark questions
- Use these question formats: ${formatsList}
- For 1-mark questions: use MCQ, Fill in the Blanks, or True/False
- For 2-3 mark questions: use Short Answer or Match the Following
- For 5-mark questions: use descriptive/short essay questions
- For 10-mark questions: use long essay or project-based questions
- Clearly label each section with the mark value (e.g., "## 1 Mark Questions")
- Include 4-6 questions per mark category
- Add an answer key at the end`;
    }

    // Build multimodal content parts
    const userContentParts: any[] = [];

    // Add audio if present
    if (audioBase64) {
      userContentParts.push({
        type: "input_audio",
        input_audio: { data: audioBase64, format: "wav" },
      });
      userContentParts.push({
        type: "text",
        text: "The above is an audio recording of a teacher speaking. They may be speaking in Hindi, Tamil, Telugu, Bengali, Marathi, Malayalam, English, or any other Indian language. Transcribe what they said accurately in whatever language they spoke, understand the topic they described, and use it as the basis for content generation. Auto-detect the spoken language.",
      });
    }

    // Add uploaded files (images/PDFs) if present
    if (files && Array.isArray(files)) {
      for (const file of files) {
        if (file.type === "application/pdf") {
          // For PDFs, send as file input
          userContentParts.push({
            type: "file",
            file: { filename: file.name, file_data: `data:application/pdf;base64,${file.data}` },
          });
        } else {
          // For images
          userContentParts.push({
            type: "image_url",
            image_url: { url: `data:${file.type};base64,${file.data}` },
          });
        }
      }
      userContentParts.push({
        type: "text",
        text: "The above files contain educational content (textbook pages, images, or documents) which may be in any Indian language. Extract the topic, key concepts, and content from these files automatically — detect the language used. Use the extracted information as the basis for generating the educational material.",
      });
    }

    const userPrompt = `Create ${contentDesc} for Grade(s) ${gradeList}.

Topic: ${topic || "General topic from the provided audio/files"}

Requirements:
- The ENTIRE content must be written in ${langName}
- Age-appropriate for the specified grade(s)
- Include vocabulary words relevant to the topic
${contentType !== "worksheet" ? "- Include 3-5 discussion questions at the end" : ""}
- Follow Indian curriculum standards (NCERT/state board)
- Make it engaging and interactive for students${worksheetInstructions}`;

    userContentParts.push({ type: "text", text: userPrompt });

    const userMessage = userContentParts.length === 1
      ? { role: "user", content: userPrompt }
      : { role: "user", content: userContentParts };

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: systemPrompt },
            userMessage,
          ],
          stream: true,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again shortly." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits in Settings." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: "AI generation failed" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("generate-content error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
