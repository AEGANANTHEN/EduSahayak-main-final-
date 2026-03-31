> Bridging educational gaps in rural multi-grade classrooms through AI-powered teaching assistance

## 🎯 Project Vision

EduSahayak is an innovative AI-powered teaching assistant specifically designed to address the unique challenges of rural, multi-grade classrooms in India. Our mission is to empower teachers by leveraging artificial intelligence to reduce workload, bridge resource gaps, and provide personalized, localized educational content.

## 🌟 Key Features

### 🎨 Multimodal Input System
- **Voice Input**: Record lessons and instructions
- **Text Input**: Direct content creation
- **Image OCR**: Upload textbook pages for automatic processing

### 📚 AI-Powered Content Generation
- **Multi-grade Differentiation**: Generate grade-specific content (Grades 1-8) from single input
- **Regional Language Support**: Hindi, Bengali, Telugu, Marathi, Tamil, English
- **Diverse Content Types**: Stories, worksheets, lesson plans, activities

### 📊 Assessment Tools
- **Audio Recording**: Capture student reading sessions
- **AI Fluency Evaluation**: Automated pronunciation and fluency assessment
- **Personalized Feedback**: Generate constructive feedback for students

### 🎯 Teacher Empowerment
- **Content Management**: Organize and filter generated materials
- **Progress Tracking**: Monitor student development
- **Low-Bandwidth Optimized**: Designed for limited internet connectivity

## 🆕 Updates

### 📄 QR Code PDF Download
- Updated the QR code system so it points directly to a PDF download instead of showing a preview URL
- QR code links to the content-file edge function which generates and serves the PDF

### ⚙️ PDF Generation Engine
- Built a full PDF generator in the content-file edge function using:
  - **pdf-lib** — For creating PDF documents programmatically
  - **@pdf-lib/fontkit** — For embedding custom fonts
  - **regenerator-runtime** — Polyfill for async/await support
  - **Noto Sans fonts (Google Fonts GitHub)** — For multilingual support

### 🌐 Multilingual Font Support
- Automatic font support for 12 Indian languages:
  - Devanagari, Tamil, Telugu, Kannada, Malayalam, Bengali, Gujarati, Gurmukhi, Oriya, Urdu
- Includes fallback strategies for unsupported text

### 📲 QR Code Integration
- QR Codes implemented using **qrcode.react**
- Each generated content has a QR code linked directly to a downloadable PDF

## 🛠 Technology Stack

### Frontend
- **React 18** with TypeScript for type safety
- **Vite** as build tool for fast development
- **React Router** for seamless navigation
- **Tailwind CSS** with custom design system
- **Shadcn/ui** component library

### Backend & AI
- **Supabase** (Edge Functions + Backend services)
- **Google Gemini (gemini-2.5-flash)** for content generation
- **Whisper API** for audio transcription
- **Custom OCR** for textbook image processing

### Database & Security
- **Supabase Database**
- **Row Level Security (RLS)**
- **JWT Authentication**
- **Real-time Data synchronization**
