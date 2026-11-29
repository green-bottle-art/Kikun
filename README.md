# Kikun — Universitas AMIKOM Yogyakarta

Sistem peminjaman ruang dan fasilitas kampus dengan Next.js 15, Prisma, dan SQLite.

## Getting Started

Install dependencies, then initialize the local database and seed sample records:

```bash
npm install
npx prisma db push
npx prisma db seed
```

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The seed imports rooms from
`Data Ruang dan Alat.xlsx` and creates five simulation accounts.

The seed also creates the faculty, study-program, lecturer course, and parallel
class data used by the cascading lecturer booking form. Laboratory and studio
bookings are restricted to lecturers and require a 2-SKS slot and course
material. Verifier accounts are isolated to their assigned approval unit.

## Local data

SQLite is stored in `prisma/dev.db`. Uploaded booking documents are private and
stored in `storage/uploads`; keep that directory persistent and backed up with
the database.

Run `npm run build` to create the production build.
