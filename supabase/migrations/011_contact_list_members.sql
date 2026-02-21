-- ============================================================
-- APEX OS — Cold Email Platform: Contact List Members
-- Migration: 011_contact_list_members.sql
-- ============================================================

-- Junction table to link CRM contacts to a reusable Cold Email contact list
CREATE TABLE IF NOT EXISTS contact_list_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    list_id UUID NOT NULL REFERENCES contact_lists(id) ON DELETE CASCADE,
    contact_id UUID NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
    added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(list_id, contact_id)
);

-- RLS Policies
ALTER TABLE contact_list_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "contact_list_members_user" ON contact_list_members FOR ALL
    USING (list_id IN (SELECT id FROM contact_lists WHERE user_id = auth.uid()));

-- Indexes for fast lookup
CREATE INDEX IF NOT EXISTS idx_contact_list_members_list_id ON contact_list_members(list_id);
CREATE INDEX IF NOT EXISTS idx_contact_list_members_contact_id ON contact_list_members(contact_id);

-- Trigger to update contact_lists.contact_count when members are added/removed
CREATE OR REPLACE FUNCTION update_contact_list_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE contact_lists SET contact_count = contact_count + 1 WHERE id = NEW.list_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE contact_lists SET contact_count = GREATEST(0, contact_count - 1) WHERE id = OLD.list_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_contact_list_count_trigger
AFTER INSERT OR DELETE ON contact_list_members
FOR EACH ROW EXECUTE FUNCTION update_contact_list_count();
