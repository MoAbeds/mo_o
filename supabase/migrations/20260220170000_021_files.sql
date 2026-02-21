-- Migration: 021_files
-- Description: Creates files table, apex-files bucket, and OCR storage integration

-- 1. Create Storage Bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('apex-files', 'apex-files', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies
CREATE POLICY "Authenticated users can upload files" 
ON storage.objects FOR INSERT 
TO authenticated 
WITH CHECK (bucket_id = 'apex-files');

CREATE POLICY "Users can access their own files" 
ON storage.objects FOR SELECT 
TO authenticated 
USING (bucket_id = 'apex-files' AND auth.uid() = owner);

CREATE POLICY "Users can delete their own files" 
ON storage.objects FOR DELETE 
TO authenticated 
USING (bucket_id = 'apex-files' AND auth.uid() = owner);

-- 2. Create Files Table
CREATE TABLE IF NOT EXISTS public.files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    bucket VARCHAR(255) DEFAULT 'apex-files',
    storage_path VARCHAR(1000) NOT NULL,
    file_name VARCHAR(500) NOT NULL,
    file_type VARCHAR(100),
    file_size BIGINT,
    
    -- Morphic Association (Attachments)
    linked_module VARCHAR(50), -- 'expense' | 'contact' | 'deal' | 'note' | 'invoice'
    linked_id UUID,
    
    -- Receipt OCR metadata
    is_receipt BOOLEAN DEFAULT false,
    ocr_merchant VARCHAR(255),
    ocr_amount DECIMAL(12,2),
    ocr_date DATE,
    ocr_category VARCHAR(100),
    ocr_confidence DECIMAL(3,2), -- 0.0 to 1.0
    ocr_raw_text TEXT,
    
    thumbnail_path VARCHAR(1000),
    is_deleted BOOLEAN DEFAULT false,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indices for performance
CREATE INDEX IF NOT EXISTS idx_files_user_id ON public.files(user_id);
CREATE INDEX IF NOT EXISTS idx_files_linked_module_id ON public.files(linked_module, linked_id);
CREATE INDEX IF NOT EXISTS idx_files_is_receipt ON public.files(is_receipt) WHERE is_receipt = true;

-- Enable RLS
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;

-- Owner RLS Policies
CREATE POLICY "Users can manage their files" 
    ON public.files FOR ALL 
    USING (auth.uid() = user_id) 
    WITH CHECK (auth.uid() = user_id);

-- Add updated_at triggers
CREATE TRIGGER update_files_updated_at BEFORE UPDATE ON public.files FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
