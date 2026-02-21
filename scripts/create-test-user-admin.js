const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
// the user likely pasted their anon or service key
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function createTestUser() {
    const email = 'testuser@aiscaleops.com';
    const password = 'TestPassword123!';

    console.log(`Attempting to register test user: ${email}...`);

    // We can try to sign up or use admin if it's a service role key.
    let { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                full_name: 'Test Setup User'
            }
        }
    });

    if (error) {
        console.error('Initial signup failed:', error.message);

        // Maybe try admin if the key has permissions
        if (error.message.includes('email') || error.message.includes('fetch')) {
            console.log('Trying admin API...');
            const adminResult = await supabase.auth.admin.createUser({
                email,
                password,
                email_confirm: true,
                user_metadata: { full_name: 'Admin Test User' }
            });

            if (adminResult.error) {
                console.error('Admin creation also failed:', adminResult.error.message);
            } else {
                console.log('✅ Successfully created user via Admin API!');
                process.exit(0);
            }
        } else {
            process.exit(1);
        }
    } else {
        console.log('✅ Successfully created test user!');
        console.log('Credentials -> Email: testuser@aiscaleops.com | Pass: TestPassword123!');
        process.exit(0);
    }
}

createTestUser();
