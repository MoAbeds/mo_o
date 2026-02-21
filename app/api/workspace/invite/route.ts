import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import crypto from "crypto";
import { Resend } from "resend";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { email, role, module_permissions } = await req.json();

    if (!email || !role) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    // 1. Ensure the current user has a workspace
    let { data: workspace } = await supabase
      .from("workspaces")
      .select("*")
      .eq("owner_id", user.id)
      .single();

    if (!workspace) {
      // Auto-create workspace for root user if none exists
      const { data: newWs, error: wsError } = await supabase
        .from("workspaces")
        .insert({ name: "My Workspace", owner_id: user.id } as any)
        .select()
        .single();
      if (wsError) throw wsError;
      workspace = newWs;
    }

    // 2. Check if a member already exists
    const { data: existingMember } = await supabase
      .from("workspace_members")
      .select("id")
      .eq("workspace_id", workspace.id)
      .eq("invited_email", email)
      .single();

    if (existingMember) {
      return NextResponse.json(
        { error: "User already invited to this workspace" },
        { status: 400 },
      );
    }

    // 3. Generate Invite Token
    const inviteToken = crypto.randomBytes(32).toString("hex");

    // 4. Create Workspace Member (Pending)
    const { data: newMember, error: memberError } = await supabase
      .from("workspace_members")
      .insert({
        workspace_id: (workspace as any).id,
        invited_email: email,
        role: role,
        invite_token: inviteToken,
        invite_accepted: false,
      } as any)
      .select()
      .single();

    if (memberError) throw memberError;

    // 5. Apply Module Permissions if member or viewer
    if (module_permissions && (role === "member" || role === "viewer")) {
      const permsToInsert = Object.keys(module_permissions).map((mod) => ({
        workspace_id: (workspace as any).id,
        member_id: newMember.id,
        module: mod,
        can_view: module_permissions[mod].can_view || false,
        can_create: module_permissions[mod].can_create || false,
        can_edit: module_permissions[mod].can_edit || false,
        can_delete: module_permissions[mod].can_delete || false,
      }));

      if (permsToInsert.length > 0) {
        const { error: permError } = await supabase
          .from("module_permissions")
          .insert(permsToInsert as any);
        if (permError) throw permError;
      }
    }

    // 6. Send Invitation Email using Resend
    if (process.env.RESEND_API_KEY) {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const inviteLink = `${appUrl}/api/workspace/invite/${inviteToken}/accept`;

      await resend.emails.send({
        from: "APEX OS <hello@mail.justin-b.com>",
        to: email,
        subject: `You've been invited to join APEX OS`,
        html: `
                    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2>You've been invited!</h2>
                        <p>You have been invited to join the <strong>{(workspace as any).name}</strong> workspace on APEX OS as a ${role}.</p>
                        <p>Click the button below to accept the invitation and securely join the team.</p>
                        <a href="${inviteLink}" style="display: inline-block; padding: 12px 24px; background-color: #3b82f6; color: white; text-decoration: none; border-radius: 6px; font-weight: bold; margin-top: 20px;">
                            Accept Invitation →
                        </a>
                    </div>
                `,
      });
    }

    return NextResponse.json({ success: true, member: newMember });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
