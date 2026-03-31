import { motion } from "framer-motion";
import { Sparkles, BookOpen, ClipboardCheck, Users, ArrowRight, Mic, Type, Image } from "lucide-react";
import { Link } from "react-router-dom";
import StatCard from "@/components/StatCard";
import heroImage from "@/assets/indian-village-school.jpg";
import logo from "@/assets/logo.png";
import teacherImg from "@/assets/indian-teacher.jpg";
import childrenImg from "@/assets/indian-children-reading.jpg";

const quickActions = [
  { to: "/generate", icon: Sparkles, label: "Generate Content", description: "Create lesson plans & stories", color: "gradient-primary text-primary-foreground" },
  { to: "/generate", icon: Mic, label: "Voice Input", description: "Record your lesson topic", color: "gradient-secondary text-secondary-foreground" },
  { to: "/generate", icon: Image, label: "Scan Textbook", description: "Upload a textbook page", color: "bg-card border border-border text-card-foreground" },
  { to: "/assessment", icon: ClipboardCheck, label: "Assess Students", description: "Evaluate reading fluency", color: "bg-card border border-border text-card-foreground" },
];

const languages = ["हिन्दी", "বাংলা", "తెలుగు", "मराठी", "தமிழ்", "മലയാളം", "English"];

const Index = () => {
  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-8">
      {/* Hero Banner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative rounded-2xl overflow-hidden h-56 lg:h-64"
      >
        <img src={heroImage} alt="Rural Indian classroom" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-foreground/80 via-foreground/50 to-transparent" />
        <div className="absolute inset-0 flex items-center p-8 lg:p-10">
          <div>
            <motion.h1
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="text-2xl lg:text-4xl font-bold text-background mb-2"
            >
              Namaste, Teacher! 🙏
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="text-background/80 text-sm lg:text-base max-w-md"
            >
              Your AI-powered assistant for creating localized, multi-grade learning materials.
            </motion.p>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <Link
                to="/generate"
                className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 rounded-lg gradient-primary text-primary-foreground text-sm font-semibold shadow-lg hover:shadow-xl transition-shadow"
              >
                <Sparkles className="w-4 h-4" />
                Start Creating
                <ArrowRight className="w-4 h-4" />
              </Link>
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={BookOpen} label="Content Generated" value="128" description="Lessons & stories this month" variant="primary" delay={0.1} />
        <StatCard icon={Users} label="Students Reached" value="342" description="Across 5 grades" variant="secondary" delay={0.2} />
        <StatCard icon={ClipboardCheck} label="Assessments" value="56" description="Fluency tests completed" delay={0.3} />
        <StatCard icon={Type} label="Languages Used" value="4" description="Regional languages active" delay={0.4} />
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action, i) => (
            <motion.div
              key={action.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * i + 0.3 }}
            >
              <Link
                to={action.to}
                className={`block p-5 rounded-xl ${action.color} hover:shadow-lg transition-all duration-200 group`}
              >
                <action.icon className="w-8 h-8 mb-3" />
                <h3 className="font-semibold">{action.label}</h3>
                <p className="text-sm opacity-70 mt-1">{action.description}</p>
                <ArrowRight className="w-4 h-4 mt-3 opacity-0 group-hover:opacity-100 transition-opacity" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Indian Education Showcase */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="glass-card rounded-xl overflow-hidden">
          <img src={teacherImg} alt="Indian teacher with students" className="w-full h-48 object-cover" />
          <div className="p-4">
            <h3 className="font-semibold">Empowering Rural Teachers</h3>
            <p className="text-sm text-muted-foreground mt-1">AI-generated content adapted for multi-grade classrooms</p>
          </div>
        </div>
        <div className="glass-card rounded-xl overflow-hidden">
          <img src={childrenImg} alt="Indian children reading together" className="w-full h-48 object-cover" />
          <div className="p-4">
            <h3 className="font-semibold">Localized Learning</h3>
            <p className="text-sm text-muted-foreground mt-1">Stories and worksheets in regional Indian languages</p>
          </div>
        </div>
      </div>

      {/* Supported Languages */}
      <div className="glass-card rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <img src={logo} alt="EduSahayak" className="w-10 h-10 rounded-lg" />
          <h2 className="text-lg font-semibold">Supported Languages</h2>
        </div>
        <div className="flex flex-wrap gap-3">
          {languages.map((lang) => (
            <span key={lang} className="px-4 py-2 rounded-full bg-muted text-sm font-medium text-muted-foreground">
              {lang}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Index;
