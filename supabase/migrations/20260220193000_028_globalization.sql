-- 028_globalization.sql
-- Prompt 52: Multi-Currency, Branding, and Timezones

-- 1. Extend business_profile for White-Label Branding
ALTER TABLE business_profile ADD COLUMN IF NOT EXISTS brand_primary_color VARCHAR(255) DEFAULT '#6366F1';
ALTER TABLE business_profile ADD COLUMN IF NOT EXISTS brand_secondary_color VARCHAR(255) DEFAULT '#8B5CF6';
ALTER TABLE business_profile ADD COLUMN IF NOT EXISTS brand_font VARCHAR(255) DEFAULT 'Inter';
ALTER TABLE business_profile ADD COLUMN IF NOT EXISTS portal_subdomain VARCHAR(255);
ALTER TABLE business_profile ADD COLUMN IF NOT EXISTS remove_apex_branding BOOLEAN DEFAULT false;

-- 2. User Localization Preferences
CREATE TABLE IF NOT EXISTS user_preferences (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    base_currency VARCHAR(10) DEFAULT 'USD',
    currency_display_format VARCHAR(50) DEFAULT 'symbol', -- 'symbol' or 'code'
    decimal_places INTEGER DEFAULT 2,
    timezone VARCHAR(255) DEFAULT 'UTC',
    language VARCHAR(10) DEFAULT 'en', -- 'en' or 'ar'
    show_hijri_dates BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for user_preferences
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own preferences"
    ON user_preferences FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- 3. Exchange Rates Cache
CREATE TABLE IF NOT EXISTS exchange_rates_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_currency VARCHAR(10) NOT NULL,
    to_currency VARCHAR(10) NOT NULL,
    rate DECIMAL(16, 8) NOT NULL,
    fetched_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(from_currency, to_currency)
);

-- Note: Exchange rates are readable by all authenticated users
ALTER TABLE exchange_rates_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read exchange rates"
    ON exchange_rates_cache FOR SELECT
    USING (auth.uid() IS NOT NULL);

-- Exchange Rates might be updated via a restricted Edge Function or manually by an admin, so we restrict write access
CREATE POLICY "Service role can orchestrate exchange rates"
    ON exchange_rates_cache FOR ALL
    USING (strpos(current_setting('request.jwt.claims', true), '"role":"service_role"') > 0);

-- 4. Contact Timezones
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS timezone VARCHAR(255);
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS working_hours_start TIME;
ALTER TABLE contacts ADD COLUMN IF NOT EXISTS working_hours_end TIME;

-- 5. Multi-Currency Expenses & Invoices
-- Make expenses multi-currency aware (keep amount as base, or treat amount as the stored value and convert for display)
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS original_currency VARCHAR(10) DEFAULT 'USD';
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS exchange_rate_at_time DECIMAL(16, 8) DEFAULT 1.0;

-- Make invoices multi-currency aware
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS currency VARCHAR(10) DEFAULT 'USD';
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS exchange_rate_to_base DECIMAL(16, 8) DEFAULT 1.0;
