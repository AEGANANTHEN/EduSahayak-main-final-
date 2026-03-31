import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Library, Search, BookOpen, FileText, GraduationCap, Puzzle, Lightbulb, Star, Clock, Trash2, ArrowUpDown, ArrowUp, ArrowDown, QrCode, X, Download } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";

interface ContentItem {
  id: string;
  title: string | null;
  topic: string;
  content_type: string;
  language: string;
  grades: string[];
  created_at: string;
  starred: boolean;
  content: string;
}

const typeIcons: Record<string, typeof BookOpen> = {
  story: BookOpen,
  worksheet: FileText,
  "lesson-plan": GraduationCap,
  activity: Puzzle,
  concept: Lightbulb,
};

const typeColors: Record<string, string> = {
  story: "bg-primary/10 text-primary",
  worksheet: "bg-secondary/10 text-secondary",
  "lesson-plan": "bg-muted text-muted-foreground",
  activity: "bg-accent text-accent-foreground",
  concept: "bg-primary/10 text-primary",
};

type SortField = "created_at" | "title" | "content_type" | "language";
type SortDir = "asc" | "desc";

const ContentLibrary = () => {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [filterType, setFilterType] = useState<string>("all");
  const [qrItem, setQrItem] = useState<ContentItem | null>(null);
  const [viewItem, setViewItem] = useState<ContentItem | null>(null);

  const fetchContents = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("generated_contents")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      toast.error("Failed to load content");
    } else {
      setContents(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchContents();
  }, [user]);

  const toggleStar = async (id: string, current: boolean) => {
    const { error } = await supabase
      .from("generated_contents")
      .update({ starred: !current })
      .eq("id", id);
    if (!error) {
      setContents((prev) => prev.map((c) => (c.id === id ? { ...c, starred: !current } : c)));
    }
  };

  const deleteItem = async (id: string) => {
    const { error } = await supabase.from("generated_contents").delete().eq("id", id);
    if (!error) {
      setContents((prev) => prev.filter((c) => c.id !== id));
      toast.success("Content deleted");
    }
  };

  const sorted = [...contents]
    .filter((c) => filterType === "all" || c.content_type === filterType)
    .filter((c) => (c.title || c.topic).toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      let valA: string, valB: string;
      if (sortField === "title") {
        valA = (a.title || a.topic).toLowerCase();
        valB = (b.title || b.topic).toLowerCase();
      } else if (sortField === "created_at") {
        valA = a.created_at;
        valB = b.created_at;
      } else {
        valA = (a as any)[sortField] || "";
        valB = (b as any)[sortField] || "";
      }
      const cmp = valA < valB ? -1 : valA > valB ? 1 : 0;
      return sortDir === "asc" ? cmp : -cmp;
    });

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const downloadQR = (item: ContentItem) => {
    const svg = document.getElementById(`qr-${item.id}`);
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    const img = new window.Image();
    img.onload = () => {
      ctx?.drawImage(img, 0, 0, 512, 512);
      const a = document.createElement("a");
      a.download = `${(item.title || item.topic).slice(0, 30)}-qr.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
    };
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  };

  const getShareUrl = (id: string) => `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/content-file?id=${id}`;

  // Auto-open content if ?view= param is present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const viewId = params.get("view");
    if (viewId && contents.length > 0) {
      const found = contents.find((c) => c.id === viewId);
      if (found) setViewItem(found);
    }
  }, [contents]);

  const SortIcon = sortDir === "asc" ? ArrowUp : ArrowDown;

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Library className="w-6 h-6 text-secondary" />
          Content Library
        </h1>
        <p className="text-muted-foreground mt-1">Browse and manage your generated learning materials</p>
      </motion.div>

      {/* Search, Filter & Sort Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search content..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-card"
          />
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[160px] bg-card">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="story">Story</SelectItem>
            <SelectItem value="worksheet">Worksheet</SelectItem>
            <SelectItem value="lesson-plan">Lesson Plan</SelectItem>
            <SelectItem value="activity">Activity</SelectItem>
            <SelectItem value="concept">Concept</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Sort Buttons */}
      <div className="flex flex-wrap gap-2">
        {([
          { field: "created_at" as SortField, label: "Date" },
          { field: "title" as SortField, label: "Title" },
          { field: "content_type" as SortField, label: "Type" },
          { field: "language" as SortField, label: "Language" },
        ]).map(({ field, label }) => (
          <Button
            key={field}
            variant={sortField === field ? "default" : "outline"}
            size="sm"
            onClick={() => toggleSort(field)}
            className="gap-1"
          >
            {label}
            {sortField === field ? <SortIcon className="w-3 h-3" /> : <ArrowUpDown className="w-3 h-3 opacity-40" />}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : sorted.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sorted.map((item, i) => {
            const Icon = typeIcons[item.content_type] || FileText;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glass-card rounded-xl p-5 hover:shadow-md transition-shadow cursor-pointer group"
                onClick={() => setViewItem(item)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className={`p-2 rounded-lg ${typeColors[item.content_type] || "bg-muted text-muted-foreground"}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => setQrItem(item)} className="opacity-0 group-hover:opacity-100 transition-opacity p-1">
                      <QrCode className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                    </button>
                    <button onClick={() => toggleStar(item.id, item.starred)} className="opacity-0 group-hover:opacity-100 transition-opacity p-1">
                      <Star className={`w-4 h-4 ${item.starred ? "fill-primary text-primary" : "text-muted-foreground"}`} />
                    </button>
                    <button onClick={() => deleteItem(item.id)} className="opacity-0 group-hover:opacity-100 transition-opacity p-1">
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </button>
                  </div>
                </div>
                <h3 className="font-semibold text-sm mb-2">{item.title || item.topic}</h3>
                <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{item.content.slice(0, 120)}...</p>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  <Badge variant="secondary" className="text-xs">{item.language}</Badge>
                  <Badge variant="outline" className="text-xs capitalize">{item.content_type.replace("-", " ")}</Badge>
                  {item.grades?.map((g) => (
                    <Badge key={g} variant="outline" className="text-xs">Grade {g}</Badge>
                  ))}
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  {new Date(item.created_at).toLocaleDateString()} · {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-20 text-center"
        >
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Library className="w-7 h-7 text-muted-foreground" />
          </div>
          <h3 className="font-semibold mb-1">No content yet</h3>
          <p className="text-sm text-muted-foreground">Generate your first learning material to see it here</p>
        </motion.div>
      )}

      {/* QR Code Dialog */}
      <Dialog open={!!qrItem} onOpenChange={() => setQrItem(null)}>
        <DialogContent className="max-w-sm text-center">
          <DialogHeader>
            <DialogTitle>QR Code</DialogTitle>
          </DialogHeader>
          {qrItem && (
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="bg-background p-4 rounded-xl border">
                <QRCodeSVG
                  id={`qr-${qrItem.id}`}
                  value={getShareUrl(qrItem.id)}
                  size={200}
                  level="M"
                />
              </div>
              <p className="text-sm text-muted-foreground">{qrItem.title || qrItem.topic}</p>
              <Button size="sm" variant="outline" onClick={() => downloadQR(qrItem)}>
                <Download className="w-4 h-4 mr-1" />
                Download QR
              </Button>
              <Button size="sm" variant="default" onClick={() => window.open(getShareUrl(qrItem.id), '_blank')}>
                <Download className="w-4 h-4 mr-1" />
                Download PDF
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Content View Dialog */}
      <Dialog open={!!viewItem} onOpenChange={() => setViewItem(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{viewItem?.title || viewItem?.topic}</DialogTitle>
          </DialogHeader>
          {viewItem && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">{viewItem.language}</Badge>
                <Badge variant="outline" className="capitalize">{viewItem.content_type.replace("-", " ")}</Badge>
                {viewItem.grades?.map((g) => (
                  <Badge key={g} variant="outline">Grade {g}</Badge>
                ))}
              </div>
              <div className="bg-muted rounded-lg p-5 whitespace-pre-wrap text-sm leading-relaxed">
                {viewItem.content}
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => { setViewItem(null); setQrItem(viewItem); }}>
                  <QrCode className="w-4 h-4 mr-1" />
                  Show QR
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ContentLibrary;
