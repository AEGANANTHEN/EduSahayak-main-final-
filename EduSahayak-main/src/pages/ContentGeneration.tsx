import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, Type, Image as ImageIcon, Sparkles, Languages, GraduationCap, FileText, BookOpen, Puzzle, Loader2, Save, ImagePlus, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { VoiceInput } from "@/components/content-generation/VoiceInput";
import { FileUpload } from "@/components/content-generation/FileUpload";

type InputMode = "text" | "voice" | "image";
type ContentType = "story" | "worksheet" | "lesson-plan" | "activity" | "concept";

const markOptions = [
  { value: "1", label: "1 Mark" },
  { value: "2", label: "2 Marks" },
  { value: "3", label: "3 Marks" },
  { value: "5", label: "5 Marks" },
  { value: "10", label: "10 Marks" },
];

type QuestionFormat = "mcq" | "fill-blanks" | "true-false" | "short-answer" | "long-answer" | "match";

const questionFormats: { value: QuestionFormat; label: string }[] = [
  { value: "mcq", label: "MCQ" },
  { value: "fill-blanks", label: "Fill in the Blanks" },
  { value: "true-false", label: "True / False" },
  { value: "short-answer", label: "Short Answer" },
  { value: "long-answer", label: "Long Answer" },
  { value: "match", label: "Match the Following" },
];

const languages = [
  { value: "hindi", label: "हिन्दी (Hindi)" },
  { value: "bengali", label: "বাংলা (Bengali)" },
  { value: "telugu", label: "తెలుగు (Telugu)" },
  { value: "marathi", label: "मराठी (Marathi)" },
  { value: "tamil", label: "தமிழ் (Tamil)" },
  { value: "malayalam", label: "മലയാളം (Malayalam)" },
  { value: "english", label: "English" },
];

const grades = Array.from({ length: 10 }, (_, i) => ({ value: `${i + 1}`, label: `Grade ${i + 1}` }));

const contentTypes: { value: ContentType; label: string; icon: typeof FileText }[] = [
  { value: "story", label: "Story", icon: BookOpen },
  { value: "worksheet", label: "Worksheet", icon: FileText },
  { value: "lesson-plan", label: "Lesson Plan", icon: GraduationCap },
  { value: "activity", label: "Activity", icon: Puzzle },
  { value: "concept", label: "Concept", icon: Sparkles },
];

const GENERATE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-content`;

const ContentGeneration = () => {
  const { user } = useAuth();
  const [inputMode, setInputMode] = useState<InputMode>("text");
  const [topic, setTopic] = useState("");
  const [language, setLanguage] = useState("hindi");
  const [selectedGrades, setSelectedGrades] = useState<string[]>(["3"]);
  const [contentType, setContentType] = useState<ContentType>("story");
  const [selectedMarks, setSelectedMarks] = useState<string[]>(["1", "2", "5"]);
  const [selectedFormats, setSelectedFormats] = useState<QuestionFormat[]>(["mcq", "short-answer"]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);




  const handleGenerateImage = async () => {
    if (!generatedContent) return;
    setIsGeneratingImage(true);
    try {
      const langName = languages.find(l => l.value === language)?.label || language;
      const imagePrompt = `Create an educational illustration for this topic: "${topic || generatedContent.slice(0, 200)}". All labels and text in the image MUST be in ${langName}. Make it colorful, child-friendly, and suitable for Indian school students.`;
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-image`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ prompt: imagePrompt }),
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Image generation failed" }));
        throw new Error(err.error);
      }
      const data = await resp.json();
      if (data.imageUrl) {
        setGeneratedImage(data.imageUrl);
        toast.success("Image generated!");
      } else {
        toast.error("No image was generated");
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to generate image");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleSave = async () => {
    if (!generatedContent || !user) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.from("generated_contents").insert({
        user_id: user.id,
        topic: topic || "Untitled",
        title: topic || "Untitled",
        language,
        grades: selectedGrades,
        content_type: contentType,
        marks: contentType === "worksheet" ? selectedMarks : null,
        question_formats: contentType === "worksheet" ? selectedFormats : null,
        content: generatedContent,
      });
      if (error) throw error;
      toast.success("Content saved to library!");
    } catch (e: any) {
      toast.error(e.message || "Failed to save");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!generatedContent || !user) return;
    setIsDownloading(true);
    try {
      // Save content first to get an ID
      const { data, error } = await supabase.from("generated_contents").insert({
        user_id: user.id,
        topic: topic || "Untitled",
        title: topic || "Untitled",
        language,
        grades: selectedGrades,
        content_type: contentType,
        marks: contentType === "worksheet" ? selectedMarks : null,
        question_formats: contentType === "worksheet" ? selectedFormats : null,
        content: generatedContent,
      }).select("id").single();
      if (error) throw error;

      const pdfUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/content-file?id=${data.id}`;
      const res = await fetch(pdfUrl);
      if (!res.ok) throw new Error("PDF generation failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${topic || "content"}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("PDF downloaded!");
    } catch (e: any) {
      toast.error(e.message || "Failed to download PDF");
    } finally {
      setIsDownloading(false);
    }
  };

  const toggleGrade = (grade: string) => {
    setSelectedGrades((prev) =>
      prev.includes(grade) ? prev.filter((g) => g !== grade) : [...prev, grade]
    );
  };

  const handleGenerate = async () => {
    if (selectedGrades.length === 0) {
      toast.error("Please select at least one grade");
      return;
    }
    if (inputMode === "text" && !topic.trim() && !audioBlob && uploadedFiles.length === 0) {
      toast.error("Please enter a topic, record audio, or upload files");
      return;
    }
    if (inputMode === "voice" && !audioBlob) {
      toast.error("Please record your voice first");
      return;
    }
    if (inputMode === "image" && uploadedFiles.length === 0) {
      toast.error("Please upload at least one file");
      return;
    }

    setIsGenerating(true);
    setGeneratedContent("");

    abortRef.current = new AbortController();

    try {
      // Convert audio blob to base64 if present
      let audioBase64: string | undefined;
      if (audioBlob) {
        const arrayBuffer = await audioBlob.arrayBuffer();
        audioBase64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
      }

      // Convert uploaded files to base64
      let filesPayload: { name: string; type: string; data: string }[] | undefined;
      if (uploadedFiles.length > 0) {
        filesPayload = await Promise.all(
          uploadedFiles.map(async (f) => {
            const arrayBuffer = await f.arrayBuffer();
            const data = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));
            return { name: f.name, type: f.type, data };
          })
        );
      }

      const resp = await fetch(GENERATE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          topic,
          language,
          grades: selectedGrades,
          contentType,
          ...(contentType === "worksheet" && {
            marks: selectedMarks,
            questionFormats: selectedFormats,
          }),
          ...(audioBase64 && { audioBase64 }),
          ...(filesPayload && { files: filesPayload }),
        }),
        signal: abortRef.current.signal,
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Generation failed" }));
        throw new Error(err.error || "Generation failed");
      }

      if (!resp.body) throw new Error("No response stream");

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let content = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIdx: number;
        while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIdx);
          buffer = buffer.slice(newlineIdx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;

          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              content += delta;
              setGeneratedContent(content);
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }

      if (!content) {
        setGeneratedContent(null);
        toast.error("No content was generated. Please try again.");
      }
    } catch (e: any) {
      if (e.name === "AbortError") return;
      console.error(e);
      toast.error(e.message || "Failed to generate content");
      setGeneratedContent(null);
    } finally {
      setIsGenerating(false);
    }
  };

  const inputModes: { mode: InputMode; icon: typeof Type; label: string }[] = [
    { mode: "text", icon: Type, label: "Text" },
    { mode: "voice", icon: Mic, label: "Voice" },
    { mode: "image", icon: ImageIcon, label: "Image" },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-primary" />
          Generate Content
        </h1>
        <p className="text-muted-foreground mt-1">Create grade-specific learning materials in regional languages</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input Panel */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card rounded-xl p-6 space-y-5"
        >
          {/* Input Mode Selector */}
          <div>
            <label className="text-sm font-medium text-muted-foreground mb-2 block">Input Method</label>
            <div className="flex gap-2">
              {inputModes.map(({ mode, icon: Icon, label }) => (
                <button
                  key={mode}
                  onClick={() => setInputMode(mode)}
                  className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-medium transition-all ${
                    inputMode === mode
                      ? "gradient-primary text-primary-foreground shadow-md"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Input Area */}
          <AnimatePresence mode="wait">
            {inputMode === "text" && (
              <motion.div key="text" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">Topic or Content</label>
                <Textarea
                  placeholder="Enter your lesson topic, e.g., 'Animals and their habitats' or paste textbook content..."
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="min-h-[120px] bg-background"
                />
              </motion.div>
            )}
            {inputMode === "voice" && (
              <VoiceInput
                onAudioCaptured={(blob) => setAudioBlob(blob)}
                onCleared={() => setAudioBlob(null)}
              />
            )}
            {inputMode === "image" && (
              <FileUpload files={uploadedFiles} onFilesChanged={setUploadedFiles} />
            )}
          </AnimatePresence>

          {/* Language */}
          <div>
            <label className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
              <Languages className="w-4 h-4" /> Target Language
            </label>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="bg-background">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {languages.map((l) => (
                  <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Grade Selection */}
          <div>
            <label className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4" /> Target Grades
            </label>
            <div className="flex flex-wrap gap-2">
              {grades.map((g) => (
                <button
                  key={g.value}
                  onClick={() => toggleGrade(g.value)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                    selectedGrades.includes(g.value)
                      ? "gradient-primary text-primary-foreground shadow-sm"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Content Type */}
          <div>
            <label className="text-sm font-medium text-muted-foreground mb-2 block">Content Type</label>
            <div className="grid grid-cols-2 gap-2">
              {contentTypes.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => setContentType(value)}
                  className={`flex items-center gap-2 p-3 rounded-lg text-sm font-medium transition-all ${
                    contentType === value
                      ? "gradient-secondary text-secondary-foreground shadow-sm"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Worksheet Options */}
          <AnimatePresence>
            {contentType === "worksheet" && (
              <motion.div
                key="worksheet-opts"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-4 overflow-hidden"
              >
                {/* Mark Distribution */}
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-2 block">Question Marks</label>
                  <div className="flex flex-wrap gap-2">
                    {markOptions.map((m) => (
                      <button
                        key={m.value}
                        onClick={() =>
                          setSelectedMarks((prev) =>
                            prev.includes(m.value) ? prev.filter((v) => v !== m.value) : [...prev, m.value]
                          )
                        }
                        className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                          selectedMarks.includes(m.value)
                            ? "gradient-primary text-primary-foreground shadow-sm"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Question Formats */}
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-2 block">Question Formats</label>
                  <div className="flex flex-wrap gap-2">
                    {questionFormats.map((f) => (
                      <button
                        key={f.value}
                        onClick={() =>
                          setSelectedFormats((prev) =>
                            prev.includes(f.value) ? prev.filter((v) => v !== f.value) : [...prev, f.value]
                          )
                        }
                        className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                          selectedFormats.includes(f.value)
                            ? "gradient-secondary text-secondary-foreground shadow-sm"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Generate Button */}
          <Button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full gradient-primary text-primary-foreground py-6 text-base font-semibold shadow-lg hover:shadow-xl transition-shadow border-0"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 mr-2" />
                Generate Content
              </>
            )}
          </Button>
        </motion.div>

        {/* Output Panel */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold">Generated Content</h2>
            {generatedContent && (
              <div className="flex gap-2">
                <Badge variant="secondary" className="bg-primary/10 text-primary">
                  {languages.find(l => l.value === language)?.label}
                </Badge>
              </div>
            )}
          </div>

          {generatedContent !== null ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="prose prose-sm max-w-none"
            >
              <div className="bg-background rounded-lg p-5 whitespace-pre-wrap text-sm leading-relaxed max-h-[600px] overflow-y-auto">
                {generatedContent || (isGenerating && <span className="text-muted-foreground animate-pulse">Generating...</span>)}
              </div>
              {generatedImage && (
                <div className="mt-4 rounded-lg overflow-hidden border">
                  <img src={generatedImage} alt="AI generated explanation" className="w-full" />
                </div>
              )}
              {!isGenerating && generatedContent && (
                <div className="flex flex-wrap gap-2 mt-4">
                  <Button variant="outline" size="sm" onClick={handleSave} disabled={isSaving}>
                    <Save className="w-4 h-4 mr-1" />
                    {isSaving ? "Saving..." : "Save to Library"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleGenerateImage} disabled={isGeneratingImage}>
                    {isGeneratingImage ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <ImagePlus className="w-4 h-4 mr-1" />}
                    {isGeneratingImage ? "Generating..." : "Generate Image"}
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleDownloadPDF} disabled={isDownloading}>
                    <Download className="w-4 h-4 mr-1" />
                    {isDownloading ? "Downloading..." : "Download PDF"}
                  </Button>
                </div>
              )}
            </motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center h-80 text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <Sparkles className="w-7 h-7 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-sm">
                Configure your settings and click <strong>Generate</strong> to create content
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default ContentGeneration;
