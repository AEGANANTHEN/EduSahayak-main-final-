import { useRef, useState } from "react";
import { Image, FileText, X, Upload, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

interface FileUploadProps {
  onFilesChanged: (files: File[]) => void;
  files: File[];
}

const MAX_SIZE = 10 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

export function FileUpload({ onFilesChanged, files }: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    const valid: File[] = [];
    Array.from(incoming).forEach((f) => {
      if (!ALLOWED.includes(f.type)) {
        toast.error(`${f.name}: unsupported format. Use JPG, PNG, WebP, or PDF.`);
        return;
      }
      if (f.size > MAX_SIZE) {
        toast.error(`${f.name}: too large (max 10MB).`);
        return;
      }
      valid.push(f);
    });
    if (valid.length) onFilesChanged([...files, ...valid]);
  };

  const removeFile = (idx: number) => onFilesChanged(files.filter((_, i) => i !== idx));

  return (
    <motion.div key="image" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => { e.preventDefault(); setDragActive(false); addFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
          dragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
        }`}
      >
        <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
        <p className="text-sm font-medium">📸 Upload Textbook Pages, Images, or PDFs</p>
        <p className="text-xs text-muted-foreground mt-1">We'll read the content & generate materials from it — any language!</p>
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.pdf"
          multiple
          className="hidden"
          onChange={(e) => addFiles(e.target.files)}
        />
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs text-primary font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{files.length} file{files.length > 1 ? "s" : ""} ready — AI will extract topics automatically</span>
          </div>
          {files.map((f, i) => (
            <div key={i} className="flex items-center gap-2 bg-muted rounded-lg px-3 py-2 text-sm">
              {f.type.startsWith("image") ? (
                <Image className="w-4 h-4 text-primary shrink-0" />
              ) : (
                <FileText className="w-4 h-4 text-primary shrink-0" />
              )}
              <span className="truncate flex-1">{f.name}</span>
              <span className="text-xs text-muted-foreground shrink-0">{(f.size / 1024).toFixed(0)}KB</span>
              <button onClick={(e) => { e.stopPropagation(); removeFile(i); }} className="text-muted-foreground hover:text-destructive">
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
