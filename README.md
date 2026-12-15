# Daily Expenses

## 1. Supabase
1. Create a project at supabase.com.
2. SQL Editor: paste all of supabase.sql and press Run.
3. Project Settings > API: copy the Project URL and the anon (or publishable) key. Never use the service_role/secret key.

## 2. Vercel
1. Upload this folder to a new GitHub repository.
2. Vercel: Add New > Project, import it (framework: Next.js).
3. Add environment variables NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, then Deploy.
4. Supabase > Authentication > URL Configuration: set Site URL to your Vercel address.

## 3. iPhone
Open the address in Safari, Share > Add to Home Screen, then sign in.

## Run locally
Copy .env.example to .env.local, fill it in, then: npm install && npm run dev
