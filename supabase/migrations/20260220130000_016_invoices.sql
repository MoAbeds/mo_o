-- Migration 016_invoices.sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Business Profile (For Invoice Branding)
CREATE TABLE IF NOT EXISTS public.business_profile (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    business_name VARCHAR,
    owner_name VARCHAR,
    email VARCHAR,
    phone VARCHAR,
    address_line1 VARCHAR,
    address_line2 VARCHAR,
    city VARCHAR,
    state VARCHAR,
    country VARCHAR,
    postal_code VARCHAR,
    logo_url VARCHAR,
    tax_id VARCHAR,
    bank_details TEXT,
    invoice_prefix VARCHAR DEFAULT 'INV',
    invoice_next_number INTEGER DEFAULT 1,
    default_payment_terms INTEGER DEFAULT 30,
    default_currency VARCHAR DEFAULT 'USD',
    default_tax_rate DECIMAL(5,2) DEFAULT 0,
    footer_text TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Invoices
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    deal_id UUID REFERENCES public.deals(id) ON DELETE SET NULL,
    contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
    invoice_number VARCHAR UNIQUE NOT NULL,
    status VARCHAR DEFAULT 'draft', -- draft, sent, viewed, partially_paid, paid, overdue, cancelled
    issue_date DATE DEFAULT CURRENT_DATE,
    due_date DATE,
    currency VARCHAR DEFAULT 'USD',
    subtotal DECIMAL(12,2) DEFAULT 0,
    discount_type VARCHAR, -- percent, fixed
    discount_value DECIMAL(12,2) DEFAULT 0,
    discount_amount DECIMAL(12,2) DEFAULT 0,
    tax_rate DECIMAL(5,2) DEFAULT 0,
    tax_amount DECIMAL(12,2) DEFAULT 0,
    total DECIMAL(12,2) DEFAULT 0,
    amount_paid DECIMAL(12,2) DEFAULT 0,
    amount_due DECIMAL(12,2) DEFAULT 0,
    notes TEXT,
    internal_notes TEXT,
    sent_at TIMESTAMPTZ,
    viewed_at TIMESTAMPTZ,
    paid_at TIMESTAMPTZ,
    reminder_sent_at TIMESTAMPTZ,
    stripe_payment_intent_id VARCHAR,
    stripe_payment_link_url VARCHAR,
    public_token VARCHAR UNIQUE DEFAULT gen_random_uuid()::text,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Invoice Line Items
CREATE TABLE IF NOT EXISTS public.invoice_line_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID REFERENCES public.invoices(id) ON DELETE CASCADE,
    sort_order INTEGER DEFAULT 0,
    description TEXT NOT NULL,
    quantity DECIMAL(10,2) DEFAULT 1,
    unit_price DECIMAL(12,2) NOT NULL,
    amount DECIMAL(12,2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Invoice Payments
CREATE TABLE IF NOT EXISTS public.invoice_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID REFERENCES public.invoices(id) ON DELETE CASCADE,
    amount DECIMAL(12,2) NOT NULL,
    payment_date DATE DEFAULT CURRENT_DATE,
    payment_method VARCHAR,
    reference VARCHAR,
    notes TEXT,
    stripe_charge_id VARCHAR,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Invoice Templates
CREATE TABLE IF NOT EXISTS public.invoice_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR NOT NULL,
    line_items JSONB DEFAULT '[]'::jsonb,
    notes TEXT,
    tax_rate DECIMAL(5,2) DEFAULT 0,
    payment_terms_days INTEGER DEFAULT 30,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.business_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_templates ENABLE ROW LEVEL SECURITY;

-- Create Policies
CREATE POLICY "Users can view their own business profile" ON public.business_profile FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own business profile" ON public.business_profile FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own business profile" ON public.business_profile FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own invoices" ON public.invoices FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own invoices" ON public.invoices FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own invoices" ON public.invoices FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own invoices" ON public.invoices FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view line items for their invoices" ON public.invoice_line_items FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.invoices WHERE id = invoice_id AND user_id = auth.uid())
);
CREATE POLICY "Users can insert line items to their invoices" ON public.invoice_line_items FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.invoices WHERE id = invoice_id AND user_id = auth.uid())
);
CREATE POLICY "Users can update line items of their invoices" ON public.invoice_line_items FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.invoices WHERE id = invoice_id AND user_id = auth.uid())
);
CREATE POLICY "Users can delete line items of their invoices" ON public.invoice_line_items FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.invoices WHERE id = invoice_id AND user_id = auth.uid())
);

CREATE POLICY "Users can view payments for their invoices" ON public.invoice_payments FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.invoices WHERE id = invoice_id AND user_id = auth.uid())
);
CREATE POLICY "Users can insert payments to their invoices" ON public.invoice_payments FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.invoices WHERE id = invoice_id AND user_id = auth.uid())
);
CREATE POLICY "Users can update payments of their invoices" ON public.invoice_payments FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.invoices WHERE id = invoice_id AND user_id = auth.uid())
);
CREATE POLICY "Users can delete payments of their invoices" ON public.invoice_payments FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.invoices WHERE id = invoice_id AND user_id = auth.uid())
);

CREATE POLICY "Users can view their own invoice templates" ON public.invoice_templates FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own invoice templates" ON public.invoice_templates FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own invoice templates" ON public.invoice_templates FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own invoice templates" ON public.invoice_templates FOR DELETE USING (auth.uid() = user_id);

-- Alter existing tables to link to invoices
ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL;
ALTER TABLE public.deals ADD COLUMN IF NOT EXISTS invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL;

-- Create RPC for Auto-Incrementing Invoice Number
CREATE OR REPLACE FUNCTION get_next_invoice_number(p_user_id UUID)
RETURNS VARCHAR AS $$
DECLARE
    v_prefix VARCHAR;
    v_next_num INTEGER;
    v_year VARCHAR;
    v_invoice_number VARCHAR;
BEGIN
    SELECT invoice_prefix, invoice_next_number 
    INTO v_prefix, v_next_num
    FROM public.business_profile
    WHERE user_id = p_user_id
    FOR UPDATE; -- Lock to prevent race condition

    IF NOT FOUND THEN
        -- Default if no profile exists
        v_prefix := 'INV';
        v_next_num := 1;
        
        -- Insert a default profile
        INSERT INTO public.business_profile (user_id, invoice_prefix, invoice_next_number)
        VALUES (p_user_id, v_prefix, 2);
    ELSE
        -- Update the next number
        UPDATE public.business_profile
        SET invoice_next_number = v_next_num + 1
        WHERE user_id = p_user_id;
    END IF;

    v_year := to_char(CURRENT_DATE, 'YYYY');
    v_invoice_number := v_prefix || '-' || v_year || '-' || lpad(v_next_num::TEXT, 4, '0');

    RETURN v_invoice_number;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
