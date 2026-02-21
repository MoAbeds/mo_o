import { createClient } from "@supabase/supabase-js";
import { faker } from "@faker-js/faker";
import * as dotenv from "dotenv";
import * as fs from "fs";
import * as path from "path";

// Load test environment
dotenv.config({ path: ".env.test" });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.test",
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const TEST_EMAIL = process.env.TEST_USER_EMAIL || "qa@aiscaleops.com";
const TEST_PASSWORD = process.env.TEST_USER_PASSWORD || "TestPassword123!";

async function seed() {
  console.log("🌱 Starting database seed...");
  let checksums: any = {};

  // 1. Create or Get Test User
  console.log(`Setting up test user: ${TEST_EMAIL}`);
  let userId: string;
  const { data: existingUser, error: checkError } =
    await supabase.auth.admin.listUsers();

  if (checkError) throw checkError;
  const user = existingUser.users.find((u) => u.email === TEST_EMAIL);

  if (user) {
    userId = user.id;
    // Note: for a fresh seed, we might want to delete all data for this user.
    await supabase.from("contacts").delete().eq("user_id", userId);
    await supabase.from("deals").delete().eq("user_id", userId);
    await supabase.from("tasks").delete().eq("user_id", userId);
    await supabase.from("expenses").delete().eq("user_id", userId);
    await supabase.from("invoices").delete().eq("user_id", userId);
    await supabase.from("notes").delete().eq("user_id", userId);
    await supabase.from("goals").delete().eq("user_id", userId);
    await supabase.from("habits").delete().eq("user_id", userId);
    await supabase.from("health_logs").delete().eq("user_id", userId);
  } else {
    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
        email_confirm: true,
      });
    if (authError) throw authError;
    userId = authData.user.id;
  }
  checksums.user = userId;

  // Business Profile
  await supabase.from("business_profile").upsert({
    user_id: userId,
    business_name: "AI Scale Ops QA",
    email: "billing@qa-aiscaleops.com",
    default_tax_rate: 5,
    invoice_prefix: "INV",
    default_currency: "USD",
  });

  // 2. CONTACTS (50 total)
  console.log("Generating 50 contacts...");
  const contacts = [];

  for (let i = 0; i < 50; i++) {
    // 20 prospect, 10 lead, 15 customer, 5 churned
    let status = "prospect";
    if (i >= 20 && i < 30) status = "lead";
    if (i >= 30 && i < 45) status = "customer";
    if (i >= 45) status = "churned";

    // 3 duplicate emails
    let email = faker.internet.email();
    if (i === 48 || i === 49) email = contacts[0].email; // specific duplicates

    // 2 Arabic names
    let firstName = faker.person.firstName();
    let lastName = faker.person.lastName();
    let phone = faker.phone.number();
    if (i === 10 || i === 11) {
      firstName = ["أحمد", "محمد"][i - 10];
      lastName = "عبدالله";
      phone = "+971501234567";
    }

    contacts.push({
      user_id: userId,
      first_name: firstName,
      last_name: lastName,
      company: faker.company.name(),
      email: i % 5 === 0 ? null : email, // some without email
      phone: i % 4 === 0 ? null : phone,
      linkedin_url:
        i % 3 === 0
          ? `https://linkedin.com/in/${firstName.toLowerCase()}`
          : null,
      status,
    });
  }

  const { data: insertedContacts, error: contactError } = await supabase
    .from("contacts")
    .insert(contacts)
    .select();
  if (contactError) throw contactError;
  checksums.contacts = insertedContacts.length;

  // 3. DEALS (20 total)
  console.log("Generating 20 deals...");
  const deals = [];
  const stages = [
    { name: "lead", count: 3, val: 5000 },
    { name: "qualified", count: 4, val: 6500 },
    { name: "proposal", count: 3, val: 7500 },
    { name: "negotiation", count: 2, val: 6000 },
    { name: "won", count: 5, val: 10000 },
    { name: "lost", count: 2, val: 2000 },
  ];

  let dealIndex = 0;
  for (const stage of stages) {
    for (let i = 0; i < stage.count; i++) {
      const contact = insertedContacts[dealIndex % insertedContacts.length];
      const isOverdue = stage.name === "proposal" && i === 0;
      let expectedDate = new Date();
      if (isOverdue) {
        expectedDate.setDate(expectedDate.getDate() - 10);
      } else {
        expectedDate.setDate(expectedDate.getDate() + 30);
      }

      deals.push({
        user_id: userId,
        contact_id: contact.id,
        title: `${contact.company || contact.first_name} - Project`,
        value: stage.val,
        currency: "USD",
        stage: stage.name,
        probability_percent:
          stage.name === "won" ? 100 : stage.name === "lost" ? 0 : 50,
        expected_close_date: expectedDate.toISOString(),
      });
      dealIndex++;
    }
  }

  const { data: insertedDeals, error: dealError } = await supabase
    .from("deals")
    .insert(deals)
    .select();
  if (dealError) throw dealError;
  checksums.deals = insertedDeals.length;

  // 4. TASKS (60 total)
  console.log("Generating 60 tasks...");
  const tasks = [];
  for (let i = 0; i < 60; i++) {
    let status = "todo";
    let priority = faker.helpers.arrayElement(["low", "medium", "high"]);
    let dueDate = new Date();

    if (i < 10) {
      // today
    } else if (i < 15) {
      // overdue
      dueDate.setDate(dueDate.getDate() - Math.floor(Math.random() * 10) - 1);
    } else if (i < 30) {
      // this week
      dueDate.setDate(dueDate.getDate() + Math.floor(Math.random() * 7));
    } else if (i < 40) {
      // in progress
      status = "in_progress";
    } else if (i < 60) {
      // completed
      status = "completed";
    }

    tasks.push({
      user_id: userId,
      title: faker.hacker.verb() + " " + faker.hacker.noun(),
      description: faker.lorem.paragraph(),
      status,
      priority,
      due_date: i >= 55 ? null : dueDate.toISOString(),
    });
  }

  const { data: insertedTasks, error: taskError } = await supabase
    .from("tasks")
    .insert(tasks)
    .select();
  if (taskError) throw taskError;
  checksums.tasks = insertedTasks.length;

  // 5. EXPENSES (100 total)
  console.log("Generating 100 expenses...");
  const expenses = [];
  for (let i = 0; i < 100; i++) {
    const mode = i < 80 ? "business" : "personal";
    let amount = faker.number.int({ min: 10, max: 200 });
    let date = faker.date.recent({ days: 90 });
    let currency = "USD";

    if (i === 99) amount = 10000; // Anomaly
    if (i === 97 || i === 98) currency = "AED"; // AED test
    if (i === 50 || i === 51 || i === 52) {
      // Dup
      amount = 45;
      date = new Date();
    }

    expenses.push({
      user_id: userId,
      title: `Expense ${i}`,
      amount,
      currency,
      mode,
      date: date.toISOString().split("T")[0],
      category: mode === "business" ? "Software" : "Groceries",
      source: "manual",
    });
  }

  const { data: insertedExpenses, error: expError } = await supabase
    .from("expenses")
    .insert(expenses)
    .select();
  if (expError) throw expError;
  checksums.expenses = insertedExpenses.length;

  // 6. INVOICES (10 total)
  console.log("Generating 10 invoices...");
  const invoices = [];
  const invStatuses = [
    "draft",
    "draft",
    "draft",
    "sent",
    "sent",
    "viewed",
    "paid",
    "overdue",
    "partially_paid",
    "draft",
  ];

  for (let i = 0; i < 10; i++) {
    const contact = insertedContacts[i];
    invoices.push({
      user_id: userId,
      contact_id: contact.id,
      invoice_number: `INV-2026-${String(i + 1).padStart(3, "0")}`,
      amount_due: 1500,
      total_amount: 1500,
      currency: "USD",
      status: invStatuses[i],
      due_date: new Date(Date.now() + 86400000 * 15)
        .toISOString()
        .split("T")[0],
      public_token: `test_tok_${i}`,
    });
  }

  const { data: insertedInvoices, error: invError } = await supabase
    .from("invoices")
    .insert(invoices)
    .select();
  if (invError) throw invError;
  checksums.invoices = insertedInvoices.length;

  // 7. NOTES (30 total)
  console.log("Generating 30 notes...");
  const notes = [];
  for (let i = 0; i < 30; i++) {
    let content = faker.lorem.paragraphs(3);
    if (i === 28 || i === 29) content = faker.lorem.paragraphs(50); // Large ones
    if (i === 27)
      content =
        "ملاحظة اختبار باللغة العربية. هذا نص طويل للتحقق من دعم القراءة من اليمين إلى اليسار.";

    notes.push({
      user_id: userId,
      title: faker.lorem.sentence(),
      content: { content },
      is_pinned: i < 5,
      is_archived: false,
      word_count: content.length,
      tags: i < 5 ? ["weekly-report"] : [],
    });
  }
  const { data: insertedNotes, error: noteError } = await supabase
    .from("notes")
    .insert(notes)
    .select();
  if (noteError) throw noteError;
  checksums.notes = insertedNotes.length;

  // 8. GOALS & HABITS (simplified)
  console.log("Generating Goals and Habits...");
  const goals = [];
  for (let i = 0; i < 8; i++) {
    goals.push({
      user_id: userId,
      title: `QA Goal ${i}`,
      category: "business",
      status: i === 7 ? "completed" : "active",
      progress_percent: i === 7 ? 100 : i === 6 ? 0 : 50,
      color: "#10b981",
    });
  }
  const { data: insertedGoals } = await supabase
    .from("goals")
    .insert(goals)
    .select();
  checksums.goals = insertedGoals?.length || 0;

  const habits = [];
  for (let i = 0; i < 6; i++) {
    habits.push({
      user_id: userId,
      title: `QA Habit ${i}`,
      frequency: "daily",
      target_count_per_period: 1,
      specific_days: [1, 2, 3, 4, 5, 6, 0],
      color: "#3b82f6",
      is_active: true,
    });
  }
  const { data: insertedHabits } = await supabase
    .from("habits")
    .insert(habits)
    .select();
  checksums.habits = insertedHabits?.length || 0;

  // Write checksums
  const checksumFile = path.resolve(
    process.cwd(),
    "scripts",
    "seed-checksums.json",
  );
  fs.mkdirSync(path.dirname(checksumFile), { recursive: true });
  fs.writeFileSync(checksumFile, JSON.stringify(checksums, null, 2));

  console.log(
    `✅ Seeded: ${checksums.contacts} contacts, ${checksums.deals} deals, ${checksums.tasks} tasks, ${checksums.expenses} expenses...`,
  );
  console.log("Seed checksums saved to scripts/seed-checksums.json");
}

seed().catch(console.error);
