---
description: How to run the application locally
---

1. Start MySQL (WAMP or XAMPP).
2. Create the database: `mysql -u root -p -e "CREATE DATABASE school_db CHARACTER SET utf8mb4"` then `mysql -u root -p school_db < database/schema.sql`.
3. At the project root, copy `.env.example` to `.env` and fill it in (`JWT_SECRET` is required, 32+ characters).
// turbo
4. Run `npm install`.
5. Create the first admin: `npm run create-admin -- "Name" admin@example.com "StrongPassword"`.
// turbo
6. Run `npm run dev`.
7. Open http://localhost:4000 in your browser.
