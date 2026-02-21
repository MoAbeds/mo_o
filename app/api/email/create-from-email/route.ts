import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const body = await request.json();
    const { messageSubject, messageBody, fromEmail, type } = body;

    if (!messageSubject || !type) {
      return new NextResponse("Missing required parameters", { status: 400 });
    }

    // 1. Try to find the associated contact to link it properly
    let contactId = null;
    if (fromEmail) {
      const { data: contact } = await supabase
        .from("contacts")
        .select("id")
        .eq("user_id", user.id)
        .ilike("email", fromEmail)
        .single();
      if (contact) contactId = contact.id;
    }

    // 2. Create the destination object
    if (type === "task") {
      const { data: task, error: taskError } = await supabase
        .from("tasks")
        .insert({
          user_id: user.id,
          title: `Email: ${messageSubject}`,
          description: messageBody
            ? `Created from email.\n\n${messageBody.replace(/<[^>]*>?/gm, "").substring(0, 500)}...`
            : null,
          status: "todo",
          priority: "medium",
          due_date: new Date().toISOString(),
        })
        .select()
        .single();

      if (taskError) throw taskError;
      return NextResponse.json({ success: true, item: task, type: "task" });
    } else if (type === "note") {
      const { data: note, error: noteError } = await supabase
        .from("notes")
        .insert({
          user_id: user.id,
          title: `Email: ${messageSubject}`,
          content: messageBody
            ? `**Created from email**\n\n${messageBody}`
            : "", // Storing raw HTML in note might need handling, but we have text/html editor
          contact_id: contactId,
        })
        .select()
        .single();

      if (noteError) throw noteError;
      return NextResponse.json({ success: true, item: note, type: "note" });
    }

    return new NextResponse("Invalid creation type", { status: 400 });
  } catch (error: any) {
    console.error("Create from email error:", error);
    return new NextResponse(`Failed to process: ${error.message}`, {
      status: 500,
    });
  }
}
