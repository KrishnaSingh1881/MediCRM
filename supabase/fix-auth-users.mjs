/**
 * fix-auth-users.mjs
 * Uses the Supabase Admin API (service role) to properly create/recreate
 * all 15 demo users with the EXACT fixed UUIDs used in the public tables.
 *
 * Run with:  node supabase/fix-auth-users.mjs
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

// ── Load env ─────────────────────────────────────────────────
const __dirname = dirname(fileURLToPath(import.meta.url))
const envPath = resolve(__dirname, '../.env.local')
const env = Object.fromEntries(
  readFileSync(envPath, 'utf8')
    .split('\n')
    .filter(l => l.includes('=') && !l.startsWith('#'))
    .map(l => l.split('=').map(s => s.trim()))
)

const SUPABASE_URL      = env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_ROLE_KEY  = env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌  Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
})

// ── Users to create ────────────────────────────────────────────
const USERS = [
  // Doctors (profile UUID = auth UUID = a0000001-...-00N)
  { id: 'a0000001-0000-0000-0000-000000000001', email: 'arjun.sharma@medicrm.in',  name: 'Dr. Arjun Sharma',  role: 'doctor'  },
  { id: 'a0000001-0000-0000-0000-000000000002', email: 'priya.nair@medicrm.in',    name: 'Dr. Priya Nair',    role: 'doctor'  },
  { id: 'a0000001-0000-0000-0000-000000000003', email: 'ravi.mehta@medicrm.in',    name: 'Dr. Ravi Mehta',    role: 'doctor'  },
  { id: 'a0000001-0000-0000-0000-000000000004', email: 'sunita.patel@medicrm.in',  name: 'Dr. Sunita Patel',  role: 'doctor'  },
  { id: 'a0000001-0000-0000-0000-000000000005', email: 'vikram.rao@medicrm.in',    name: 'Dr. Vikram Rao',    role: 'doctor'  },
  // Patients (profile UUID = auth UUID = c0000001-...-00N)
  { id: 'c0000001-0000-0000-0000-000000000001', email: 'rahul.gupta@gmail.com',    name: 'Rahul Gupta',       role: 'patient' },
  { id: 'c0000001-0000-0000-0000-000000000002', email: 'anjali.singh@gmail.com',   name: 'Anjali Singh',      role: 'patient' },
  { id: 'c0000001-0000-0000-0000-000000000003', email: 'mohan.das@gmail.com',      name: 'Mohan Das',         role: 'patient' },
  { id: 'c0000001-0000-0000-0000-000000000004', email: 'kavya.reddy@gmail.com',    name: 'Kavya Reddy',       role: 'patient' },
  { id: 'c0000001-0000-0000-0000-000000000005', email: 'suresh.kumar@gmail.com',   name: 'Suresh Kumar',      role: 'patient' },
  { id: 'c0000001-0000-0000-0000-000000000006', email: 'preethi.iyer@gmail.com',   name: 'Preethi Iyer',      role: 'patient' },
  { id: 'c0000001-0000-0000-0000-000000000007', email: 'deepak.joshi@gmail.com',   name: 'Deepak Joshi',      role: 'patient' },
  { id: 'c0000001-0000-0000-0000-000000000008', email: 'lakshmi.pillai@gmail.com', name: 'Lakshmi Pillai',    role: 'patient' },
  { id: 'c0000001-0000-0000-0000-000000000009', email: 'amit.verma@gmail.com',     name: 'Amit Verma',        role: 'patient' },
  { id: 'c0000001-0000-0000-0000-000000000010', email: 'nisha.agarwal@gmail.com',  name: 'Nisha Agarwal',     role: 'patient' },
]

const PASSWORD = '12345678'

async function run() {
  console.log(`\n🔧 Fixing auth users on: ${SUPABASE_URL}\n`)
  let ok = 0, fail = 0

  for (const u of USERS) {
    // Step 1: Try to delete any existing bad state for this user
    await supabase.auth.admin.deleteUser(u.id)

    // Step 2: Re-create via Admin API — this correctly sets up
    //         auth.users + auth.identities in one call
    const { data, error } = await supabase.auth.admin.createUser({
      user_id:       u.id,          // keep the exact UUID used in public tables
      email:         u.email,
      password:      PASSWORD,
      email_confirm: true,          // skip email verification
      user_metadata: { full_name: u.name, role: u.role }
    })

    if (error) {
      console.error(`  ❌  ${u.email.padEnd(32)} ${error.message}`)
      fail++
    } else {
      console.log(`  ✅  ${u.email.padEnd(32)} id=${data.user.id}`)
      ok++
    }
  }

  // Step 3: Make sure profiles have correct roles
  if (ok > 0) {
    console.log('\n📝 Updating profile roles...')
    const { error: e1 } = await supabase.from('profiles')
      .update({ role: 'doctor' })
      .in('id', USERS.filter(u => u.role === 'doctor').map(u => u.id))
    const { error: e2 } = await supabase.from('profiles')
      .update({ role: 'patient' })
      .in('id', USERS.filter(u => u.role === 'patient').map(u => u.id))

    if (e1 || e2) console.error('  ⚠️  Profile role update failed:', e1?.message || e2?.message)
    else console.log('  ✅  Profile roles set correctly')
  }

  console.log(`\n✨ Done: ${ok} created, ${fail} failed.\n`)
  if (ok > 0) {
    console.log('Login credentials (all users):')
    console.log(`  Password: ${PASSWORD}`)
    USERS.forEach(u => console.log(`  ${u.role.padEnd(8)} ${u.email}`))
  }
}

run().catch(console.error)
