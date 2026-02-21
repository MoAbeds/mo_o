const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey || supabaseUrl.includes('placeholder')) {
    console.error('Error: Supabase credentials in .env.local are invalid or placeholders.');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function createTestUser() {
    const email = 'testuser@aiscaleops.com';
    const password = 'TestPassword123!';

    console.log(`Attempting to register user: ${email}...`);

    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                full_name: 'Test Setup User'
            }
        }
    });

    if (error) {
        if (error.message.includes('User already registered')) {
            console.log('User is already registered! You can log in with:');
            console.log(`Email: ${email}`);
            console.log(`Password: ${password}`);
            process.exit(0);
        }
        console.error('Failed to create user:', error.message);
        process.exit(1);
    }

    console.log('✅ Successfully created test user!');
    console.log('--- CREDENTIALS ---');
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}`);
    console.log('-------------------');

    // Note: Depending on Supabase settings, email confirmation might be required.
    // If email confirmation is ON, we should tell the user to turn it off for local testing
    // or use the service role key to bypass.
}

createTestUser();
