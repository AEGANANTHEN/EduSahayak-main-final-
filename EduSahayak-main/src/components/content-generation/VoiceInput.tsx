import { Mic, Square, Trash2 } from "lucide-react";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useEffect } from "react";

interface VoiceInputProps {
  onAudioCaptured: (blob: Blob) => void;
  onCleared: () => void;
}

const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

export function VoiceInput({ onAudioCaptured, onCleared }: VoiceInputProps) {
  const { isRecording, audioBlob, duration, startRecording, stopRecording, clearRecording } = useAudioRecorder();

  // Auto-capture when recording stops
  useEffect(() => {
    if (audioBlob) {
      onAudioCaptured(audioBlob);
    }
  }, [audioBlob, onAudioCaptured]);

  const handleStart = async () => {
    try {
      await startRecording();
    } catch {
      toast.error("Could not access microphone. Please allow mic access.");
    }
  };

  const handleClear = () => {
    clearRecording();
    onCleared();
  };

  return (
    <motion.div key="voice" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center py-6 space-y-4">
      {!audioBlob ? (
        <>
          <button
            onClick={isRecording ? stopRecording : handleStart}
            className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center transition-shadow ${
              isRecording
                ? "bg-destructive text-destructive-foreground animate-pulse shadow-lg"
                : "gradient-primary text-primary-foreground hover:shadow-lg"
            }`}
          >
            {isRecording ? <Square className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
          </button>
          <p className="text-sm text-muted-foreground">
            {isRecording ? `Recording... ${formatTime(duration)}` : "🎙️ Speak in any language — just like Google Assistant"}
          </p>
          <p className="text-xs text-muted-foreground/70">
            Hindi, Tamil, Telugu, Bengali, English... we'll understand it all
          </p>
        </>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-center gap-2">
            <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />
            <span className="text-sm font-medium">✅ Voice captured ({formatTime(duration)}) — ready to generate!</span>
          </div>
          <audio src={URL.createObjectURL(audioBlob)} controls className="mx-auto" />
          <div className="flex justify-center gap-2">
            <Button variant="outline" size="sm" onClick={handleClear}>
              <Trash2 className="w-4 h-4 mr-1" /> Re-record
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">Your voice will be transcribed & used as the topic automatically</p>
        </div>
      )}
    </motion.div>
  );
}
