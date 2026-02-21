import { createClient } from "@/lib/supabase/server";

export type PermissionAction = "view" | "create" | "edit" | "delete";

export async function checkPermission(
  userId: string,
  module: string,
  action: PermissionAction,
  resourceOwnerId?: string,
): Promise<boolean> {
  // If the user owns the resource (or is acting on their own global resources), they have full access
  if (!resourceOwnerId || userId === resourceOwnerId) return true;

  const supabase = await createClient();

  // Find if they share a workspace where resourceOwnerId is the owner
  // and userId is a member with the specific module permission granted.
  const { data: rawMemberData } = await supabase
    .from("workspace_members")
    .select(
      `
      id,
      role,
      workspaces!inner ( owner_id ),
      module_permissions ( module, can_view, can_create, can_edit, can_delete )
    `,
    )
    .eq("user_id", userId)
    .eq("workspaces.owner_id", resourceOwnerId)
    .single();

  const memberData: any = rawMemberData;

  if (!memberData) return false;

  // Owners and Admins have full access
  if (memberData.role === "owner" || memberData.role === "admin") return true;

  // For members and viewers, check exact module permissions
  if (memberData.role === "member" || memberData.role === "viewer") {
    // The Supabase types for embedded joins might return arrays or single objects depending on queries.
    const permissionsList = Array.isArray(memberData.module_permissions)
      ? memberData.module_permissions
      : [memberData.module_permissions].filter(Boolean);

    const modPerm = permissionsList.find((p: any) => p.module === module);
    if (!modPerm) return false;

    switch (action) {
      case "view":
        return modPerm.can_view;
      case "create":
        return modPerm.can_create;
      case "edit":
        return modPerm.can_edit;
      case "delete":
        return modPerm.can_delete;
      default:
        return false;
    }
  }

  return false;
}
