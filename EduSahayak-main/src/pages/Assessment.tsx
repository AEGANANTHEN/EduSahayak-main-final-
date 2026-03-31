import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ClipboardCheck, Mic, Square, BarChart3, Users, Plus, Trash2, Archive,
  RotateCcw, MoreVertical, Edit2, Check, X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

interface Classroom {
  id: string;
  name: string;
  standard: string;
  section: string;
  studentCount: number;
  archived: boolean;
  createdAt: string;
}

const standards = Array.from({ length: 10 }, (_, i) => ({
  value: `${i + 1}`,
  label: `Standard ${i + 1}`,
}));

const Assessment = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [selectedClassroom, setSelectedClassroom] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [newStandard, setNewStandard] = useState("");
  const [newSection, setNewSection] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [classroomTab, setClassroomTab] = useState("active");

  const [classrooms, setClassrooms] = useState<Classroom[]>([
    { id: "1", name: "Morning Batch", standard: "3", section: "A", studentCount: 0, archived: false, createdAt: new Date().toISOString() },
    { id: "2", name: "Afternoon Batch", standard: "5", section: "A", studentCount: 0, archived: false, createdAt: new Date().toISOString() },
  ]);

  const activeClassrooms = classrooms.filter((c) => !c.archived);
  const archivedClassrooms = classrooms.filter((c) => c.archived);

  const addClassroom = () => {
    if (!newClassName.trim() || !newStandard) {
      toast.error("Please enter a name and select a standard");
      return;
    }
    const newClassroom: Classroom = {
      id: crypto.randomUUID(),
      name: newClassName.trim(),
      standard: newStandard,
      section: newSection.trim() || "A",
      studentCount: 0,
      archived: false,
      createdAt: new Date().toISOString(),
    };
    setClassrooms((prev) => [...prev, newClassroom]);
    setNewClassName("");
    setNewStandard("");
    setNewSection("");
    setShowAddDialog(false);
    toast.success("Classroom added");
  };

  const archiveClassroom = (id: string) => {
    setClassrooms((prev) =>
      prev.map((c) => (c.id === id ? { ...c, archived: true } : c))
    );
    if (selectedClassroom === id) setSelectedClassroom("");
    toast.success("Classroom archived");
  };

  const restoreClassroom = (id: string) => {
    setClassrooms((prev) =>
      prev.map((c) => (c.id === id ? { ...c, archived: false } : c))
    );
    toast.success("Classroom restored");
  };

  const deleteClassroom = (id: string) => {
    setClassrooms((prev) => prev.filter((c) => c.id !== id));
    if (selectedClassroom === id) setSelectedClassroom("");
    toast.success("Classroom deleted permanently");
  };

  const startEditing = (c: Classroom) => {
    setEditingId(c.id);
    setEditName(c.name);
  };

  const saveEdit = (id: string) => {
    if (!editName.trim()) return;
    setClassrooms((prev) =>
      prev.map((c) => (c.id === id ? { ...c, name: editName.trim() } : c))
    );
    setEditingId(null);
    toast.success("Classroom renamed");
  };

  const ClassroomCard = ({ c, isArchived }: { c: Classroom; isArchived: boolean }) => (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
        selectedClassroom === c.id && !isArchived
          ? "bg-primary/10 border border-primary/30"
          : "bg-background hover:bg-muted/50"
      }`}
    >
      <button
        onClick={() => !isArchived && setSelectedClassroom(c.id)}
        className="flex-1 flex items-center gap-3 text-left"
        disabled={isArchived}
      >
        <div className="w-10 h-10 rounded-lg gradient-secondary flex items-center justify-center text-secondary-foreground text-sm font-bold shrink-0">
          {c.standard}
        </div>
        <div className="min-w-0 flex-1">
          {editingId === c.id ? (
            <div className="flex items-center gap-1">
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="h-7 text-sm bg-background"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && saveEdit(c.id)}
              />
              <button onClick={() => saveEdit(c.id)} className="text-success"><Check className="w-4 h-4" /></button>
              <button onClick={() => setEditingId(null)} className="text-muted-foreground"><X className="w-4 h-4" /></button>
            </div>
          ) : (
            <>
              <span className="text-sm font-medium block truncate">{c.name}</span>
              <span className="text-xs text-muted-foreground">
                Std {c.standard}-{c.section}
              </span>
            </>
          )}
        </div>
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="p-1.5 rounded-md text-muted-foreground hover:bg-muted transition-colors">
            <MoreVertical className="w-4 h-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {!isArchived && (
            <>
              <DropdownMenuItem onClick={() => startEditing(c)}>
                <Edit2 className="w-4 h-4 mr-2" /> Rename
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => archiveClassroom(c.id)}>
                <Archive className="w-4 h-4 mr-2" /> Archive
              </DropdownMenuItem>
            </>
          )}
          {isArchived && (
            <DropdownMenuItem onClick={() => restoreClassroom(c.id)}>
              <RotateCcw className="w-4 h-4 mr-2" /> Restore
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onClick={() => deleteClassroom(c.id)}
            className="text-destructive focus:text-destructive"
          >
            <Trash2 className="w-4 h-4 mr-2" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </motion.div>
  );

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ClipboardCheck className="w-6 h-6 text-secondary" />
          Assessment Tools
        </h1>
        <p className="text-muted-foreground mt-1">Manage classrooms and evaluate student reading fluency</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Classroom Management */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <Users className="w-4 h-4" /> Classrooms
            </h2>
            <Button size="sm" onClick={() => setShowAddDialog(true)} className="gradient-primary text-primary-foreground border-0 h-8 px-3">
              <Plus className="w-4 h-4 mr-1" /> Add
            </Button>
          </div>

          <Tabs value={classroomTab} onValueChange={setClassroomTab}>
            <TabsList className="w-full mb-3">
              <TabsTrigger value="active" className="flex-1 text-xs">
                Active ({activeClassrooms.length})
              </TabsTrigger>
              <TabsTrigger value="archived" className="flex-1 text-xs">
                Archived ({archivedClassrooms.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="active" className="space-y-2 mt-0">
              <AnimatePresence>
                {activeClassrooms.length > 0 ? (
                  activeClassrooms.map((c) => <ClassroomCard key={c.id} c={c} isArchived={false} />)
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-6">No active classrooms. Add one to get started.</p>
                )}
              </AnimatePresence>
            </TabsContent>

            <TabsContent value="archived" className="space-y-2 mt-0">
              <AnimatePresence>
                {archivedClassrooms.length > 0 ? (
                  archivedClassrooms.map((c) => <ClassroomCard key={c.id} c={c} isArchived={true} />)
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-6">No archived classrooms.</p>
                )}
              </AnimatePresence>
            </TabsContent>
          </Tabs>
        </motion.div>

        {/* Recording Panel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="glass-card rounded-xl p-6 space-y-5"
        >
          <h2 className="font-semibold">New Fluency Assessment</h2>

          <div>
            <label className="text-sm font-medium text-muted-foreground mb-2 block">Classroom</label>
            <Select value={selectedClassroom} onValueChange={setSelectedClassroom}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Select a classroom" />
              </SelectTrigger>
              <SelectContent>
                {activeClassrooms.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name} (Std {c.standard}-{c.section})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium text-muted-foreground mb-2 block">Student Name</label>
            <Input
              placeholder="Enter student name"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="bg-background"
            />
          </div>

          <div className="text-center py-4">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsRecording(!isRecording)}
              className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto transition-all ${
                isRecording
                  ? "bg-destructive text-destructive-foreground shadow-lg animate-pulse"
                  : "gradient-secondary text-secondary-foreground shadow-md hover:shadow-lg"
              }`}
            >
              {isRecording ? <Square className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
            </motion.button>
            <p className="text-sm text-muted-foreground mt-3">
              {isRecording ? "Recording... Tap to stop" : "Tap to start recording"}
            </p>
          </div>

          <div className="bg-muted rounded-lg p-4">
            <p className="text-xs text-muted-foreground mb-2">Suggested Reading Passage:</p>
            <p className="text-sm leading-relaxed">
              "एक गाँव में एक किसान रहता था। उसके पास एक सुंदर बगीचा था। बगीचे में कई प्रकार के फूल खिलते थे।"
            </p>
          </div>

          <Button
            className="w-full gradient-primary text-primary-foreground border-0"
            disabled={!studentName || !selectedClassroom || isRecording}
          >
            <BarChart3 className="w-4 h-4 mr-2" />
            Evaluate Fluency
          </Button>
        </motion.div>

        {/* Results Empty State */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card rounded-xl p-6 flex flex-col items-center justify-center text-center"
        >
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <BarChart3 className="w-7 h-7 text-muted-foreground" />
          </div>
          <h2 className="font-semibold mb-2">No Assessments Yet</h2>
          <p className="text-sm text-muted-foreground max-w-xs">
            Select a classroom, enter a student name, and record a reading session to see fluency results here.
          </p>
        </motion.div>
      </div>

      {/* Add Classroom Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Classroom</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Classroom Name</label>
              <Input
                placeholder="e.g., Morning Batch, Group A"
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Standard</label>
              <Select value={newStandard} onValueChange={setNewStandard}>
                <SelectTrigger>
                  <SelectValue placeholder="Select standard" />
                </SelectTrigger>
                <SelectContent>
                  {standards.map((s) => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Section</label>
              <Input
                placeholder="e.g., A, B, C"
                value={newSection}
                onChange={(e) => setNewSection(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
            <Button onClick={addClassroom} className="gradient-primary text-primary-foreground border-0">
              <Plus className="w-4 h-4 mr-1" /> Add Classroom
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Assessment;
