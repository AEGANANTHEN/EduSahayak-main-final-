
CREATE TABLE public.generated_contents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT,
  topic TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'hindi',
  grades TEXT[] NOT NULL DEFAULT '{}',
  content_type TEXT NOT NULL DEFAULT 'story',
  marks TEXT[],
  question_formats TEXT[],
  content TEXT NOT NULL,
  starred BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.generated_contents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own content"
  ON public.generated_contents FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own content"
  ON public.generated_contents FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own content"
  ON public.generated_contents FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own content"
  ON public.generated_contents FOR DELETE
  USING (auth.uid() = user_id);

CREATE TRIGGER update_generated_contents_updated_at
  BEFORE UPDATE ON public.generated_contents
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
