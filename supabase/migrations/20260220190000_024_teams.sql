-- Teams and Workspaces Schema
CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR NOT NULL,
  owner_id UUID REFERENCES auth.users NOT NULL,
  plan VARCHAR DEFAULT 'solo',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users,
  role VARCHAR DEFAULT 'member',
  invited_email VARCHAR,
  invite_token VARCHAR,
  invite_accepted BOOLEAN DEFAULT false,
  joined_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(workspace_id, invited_email),
  UNIQUE(workspace_id, user_id)
);

CREATE TABLE module_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  member_id UUID REFERENCES workspace_members(id) ON DELETE CASCADE,
  module VARCHAR NOT NULL,
  can_view BOOLEAN DEFAULT false,
  can_create BOOLEAN DEFAULT false,
  can_edit BOOLEAN DEFAULT false,
  can_delete BOOLEAN DEFAULT false,
  UNIQUE(member_id, module)
);

ALTER TABLE tasks ADD COLUMN assigned_to_user_id UUID REFERENCES auth.users;
ALTER TABLE tasks ADD COLUMN created_by_user_id UUID REFERENCES auth.users;
ALTER TABLE deals ADD COLUMN assigned_to_user_id UUID REFERENCES auth.users;

-- RLS
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE module_permissions ENABLE ROW LEVEL SECURITY;

-- Workspace Policies
CREATE POLICY "Users can view workspaces they own or belong to"
  ON workspaces FOR SELECT
  USING (
    owner_id = auth.uid() OR
    id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can update workspaces they own"
  ON workspaces FOR UPDATE
  USING (owner_id = auth.uid());

CREATE POLICY "Users can insert workspaces"
  ON workspaces FOR INSERT
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Users can delete workspaces they own"
  ON workspaces FOR DELETE
  USING (owner_id = auth.uid());

-- Workspace Members
CREATE POLICY "Users can view members of their workspaces"
  ON workspace_members FOR SELECT
  USING (
    user_id = auth.uid() OR
    workspace_id IN (SELECT id FROM workspaces WHERE owner_id = auth.uid()) OR
    workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid()) OR
    invited_email = (SELECT email FROM auth.users WHERE id = auth.uid())
  );

CREATE POLICY "Workspace owners & admins can insert members"
  ON workspace_members FOR INSERT
  WITH CHECK (
    workspace_id IN (SELECT id FROM workspaces WHERE owner_id = auth.uid()) OR
    workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() AND role IN ('owner', 'admin'))
  );

CREATE POLICY "Users can update their own membership or admins can update others"
  ON workspace_members FOR UPDATE
  USING (
    user_id = auth.uid() OR
    invited_email = (SELECT email FROM auth.users WHERE id = auth.uid()) OR
    workspace_id IN (SELECT id FROM workspaces WHERE owner_id = auth.uid()) OR
    workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() AND role IN ('owner', 'admin'))
  );

CREATE POLICY "Workspace owners & admins can delete members"
  ON workspace_members FOR DELETE
  USING (
    user_id = auth.uid() OR
    workspace_id IN (SELECT id FROM workspaces WHERE owner_id = auth.uid()) OR
    workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() AND role IN ('owner', 'admin'))
  );

-- Module Permissions
CREATE POLICY "Users can view permissions for their workspaces"
  ON module_permissions FOR SELECT
  USING (
    workspace_id IN (SELECT id FROM workspaces WHERE owner_id = auth.uid()) OR
    workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Workspace admins can insert permissions"
  ON module_permissions FOR INSERT
  WITH CHECK (
    workspace_id IN (SELECT id FROM workspaces WHERE owner_id = auth.uid()) OR
    workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() AND role IN ('owner', 'admin'))
  );

CREATE POLICY "Workspace admins can update permissions"
  ON module_permissions FOR UPDATE
  USING (
    workspace_id IN (SELECT id FROM workspaces WHERE owner_id = auth.uid()) OR
    workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() AND role IN ('owner', 'admin'))
  );

CREATE POLICY "Workspace admins can delete permissions"
  ON module_permissions FOR DELETE
  USING (
    workspace_id IN (SELECT id FROM workspaces WHERE owner_id = auth.uid()) OR
    workspace_id IN (SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() AND role IN ('owner', 'admin'))
  );

-- Helper function to check if the current user has access to a specific resource owner's data
CREATE OR REPLACE FUNCTION shares_workspace_with(resource_owner_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    resource_owner_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM workspace_members w1
      JOIN workspace_members w2 ON w1.workspace_id = w2.workspace_id
      WHERE w1.user_id = auth.uid() AND w2.user_id = resource_owner_id
    ) OR
    EXISTS (
      SELECT 1 FROM workspaces w
      JOIN workspace_members m ON w.id = m.workspace_id
      WHERE w.owner_id = resource_owner_id AND m.user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM workspaces w
      JOIN workspace_members m ON w.id = m.workspace_id
      WHERE w.owner_id = auth.uid() AND m.user_id = resource_owner_id
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
