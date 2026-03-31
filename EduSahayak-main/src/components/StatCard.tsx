import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  description: string;
  variant?: "primary" | "secondary" | "muted";
  delay?: number;
}

const StatCard = ({ icon: Icon, label, value, description, variant = "muted", delay = 0 }: StatCardProps) => {
  const variantStyles = {
    primary: "gradient-primary text-primary-foreground",
    secondary: "gradient-secondary text-secondary-foreground",
    muted: "bg-card border border-border",
  };

  const iconBg = {
    primary: "bg-primary-foreground/20",
    secondary: "bg-secondary-foreground/20",
    muted: "bg-primary/10",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className={`rounded-xl p-5 ${variantStyles[variant]}`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className={`text-sm font-medium ${variant === "muted" ? "text-muted-foreground" : "opacity-80"}`}>
            {label}
          </p>
          <p className="text-3xl font-bold mt-1">{value}</p>
          <p className={`text-xs mt-1 ${variant === "muted" ? "text-muted-foreground" : "opacity-70"}`}>
            {description}
          </p>
        </div>
        <div className={`p-2.5 rounded-lg ${iconBg[variant]}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </motion.div>
  );
};

export default StatCard;
