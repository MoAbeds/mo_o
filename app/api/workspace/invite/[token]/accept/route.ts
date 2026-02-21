import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  req: Request,
  { params }: { params: { token: string } },
) {
  try {
    const supabase = await createClient();
    const url = new URL(req.url);
    const { token } = params;

    // 1. Verify token exists
    const { data: rawMember, error: memberError } = await supabase
      .from("workspace_members")
      .select("*, workspaces(name)")
      .eq("invite_token", token)
      .single();

    const member = rawMember as any;

    if (memberError || !member) {
      return NextResponse.redirect(
        new URL("/login?error=Invalid+or+expired+invitation", req.url),
      );
    }

    if (member.invite_accepted) {
      return NextResponse.redirect(new URL("/crm", req.url));
    }

    // 2. Check if a user is currently logged in
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      // User is not logged in. Redirect to registration with the token so they can make an account.
      // When they finish registering, they should be redirected back here.
      return NextResponse.redirect(
        new URL(
          `/register?email=${encodeURIComponent(member.invited_email)}&next=/api/workspace/invite/${token}/accept`,
          req.url,
        ),
      );
    }

    // 3. Ensure the logged-in user matches the invited email (security check)
    if (user.email !== member.invited_email) {
      return NextResponse.redirect(
        new URL(
          "/login?error=Please+login+with+the+invited+email+address",
          req.url,
        ),
      );
    }

    // 4. Accept the invitation
    const { error: updateError } = await supabase
      .from("workspace_members")
      .update({
        user_id: user.id,
        invite_accepted: true,
        joined_at: new Date().toISOString(),
        invite_token: null, // Clear token after use
      } as any)
      .eq("id", member.id);

    if (updateError) throw updateError;

    // 5. Success! Redirect to the dashboard
    return NextResponse.redirect(
      new URL("/crm?success=Welcome+to+the+team", req.url),
    );
  } catch (error: any) {
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(error.message)}`, req.url),
    );
  }
}
