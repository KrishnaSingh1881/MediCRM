# 🔐 MediCRM User Setup & Credentials Guide

This guide explains how to set up users and roles in your local MediCRM environment. Since MediCRM uses Role-Based Access Control (RBAC), users must have a specific role assigned in their metadata to access restricted areas.

---

## 🚀 Quick Setup (SQL Editor)

The fastest way to create test users is to run these SQL commands in your Supabase Dashboard SQL Editor (`http://localhost:54323` if running local Supabase).

> [!IMPORTANT]
> These commands create the **Profile** entries. You still need to create the corresponding users in the **Authentication** tab with the same Email/Password.

### 1. Create an Admin
```sql
-- Replace with the ID you get after creating a user in Auth tab
-- Or use this to manually "elevate" a user to admin:
UPDATE public.profiles 
SET role = 'admin' 
WHERE email = 'admin@medicrm.com';
```

---

## 🛠️ Manual Setup via Supabase Dashboard

### Phase 1: Create the User in Auth
1. Go to **Authentication** > **Users**.
2. Click **Add User** > **Create new user**.
3. Enter Email (e.g., `admin@medicrm.com`) and a Password.
4. **Uncheck** "Auto-confirm user" if you want to test email confirmation, or keep it checked for instant access.

### Phase 2: Assign the Role
By default, every new user is assigned the `patient` role. To change this:
1. Go to **Table Editor** > **profiles**.
2. Find the user you just created.
3. Change the `role` column value to `admin`, `doctor`, or `receptionist`.

---

## 🧑‍🤝‍🧑 Suggested Test Credentials

Since this is a local development environment, you can use these suggested accounts:

| Role | Email | Password | Purpose |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@medicrm.com` | `password123` | System config, user management, analytics. |
| **Doctor** | `doctor@medicrm.com` | `password123` | Prescriptions, medical records, schedules. |
| **Receptionist** | `staff@medicrm.com` | `password123` | Booking, walk-ins, billing/payments. |
| **Patient** | `patient@medicrm.com` | `password123` | Personal health records, appointments. |

---

## 🧪 Advanced: Creating Users with Metadata (CLI/Code)

If you are creating users via the Supabase Auth API (e.g., using a script), include the `role` in the `options.data` object. The `handle_new_user` trigger will automatically pick it up.

```typescript
const { data, error } = await supabase.auth.signUp({
  email: 'doctor@medicrm.com',
  password: 'password123',
  options: {
    data: {
      full_name: 'Dr. John Smith',
      role: 'doctor' // This is the magic line!
    }
  }
})
```

---

## ❓ Troubleshooting

### "I logged in but I'm redirected to /patient (or I see 404)"
1. Check the `profiles` table in Supabase.
2. Ensure your user's `role` column is set correctly (all lowercase).
3. Log out and log back in (roles are cached in the JWT session).

### "I can't see the Admin Dashboard"
Ensure you are accessing `/admin`. If the middleware kicks you back to `/login` or `/patient`, it means your JWT doesn't have the `user_role: admin` claim.
> [!TIP]
> You may need to sign out and sign back in for role changes to take effect in your browser session.
