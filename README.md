# Daymark

A private, multi-user countdown calendar for events and tasks.

## Why not GitHub Pages?

GitHub Pages only serves static files. It cannot safely provide password authentication,
private per-user events, or an administrative dashboard. Keep this public source repository
on GitHub, but deploy the application to **Vercel** and use a managed PostgreSQL database
such as **Neon** or **Supabase**.

## Local setup

1. Install Node.js 20+ and run `npm install`.
2. Copy `.env.example` to `.env`.
3. For quick local development, set `DATABASE_URL="file:./dev.db"` and change the
   Prisma provider in `prisma/schema.prisma` from `postgresql` to `sqlite`.
4. Run:

   ```sh
   npx prisma db push
   npm run seed
   npm run dev
   ```

5. Open `http://localhost:3000`.

The seed script creates the administrative account from `ADMIN_USERNAME` and
`ADMIN_PASSWORD`. Never commit those values. In production, use a long random
`SESSION_SECRET` and a strong admin password.

## Production deployment

1. Create a PostgreSQL database in Neon or Supabase.
2. Import the GitHub repository into Vercel.
3. Add `DATABASE_URL`, `SESSION_SECRET`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD`
   to Vercel environment variables.
4. Use `npm run build` as the build command. The build runs `prisma generate`.
5. Run `npm run seed` once against the production database.

## Security model

- Passwords are hashed with bcrypt.
- Sessions use signed JWTs in HTTP-only, same-site cookies.
- Every event/category query is scoped to the signed-in user.
- Admin routes verify the user's database role on the server.
- The admin account is provisioned from deployment secrets, not hard-coded.

