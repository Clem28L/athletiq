# AthletiQ — Local setup

The database was hosted on Aiven. If it is no longer available after
21 December 2026, please use the supplied `athletiq_DB.sql` export.
It contains the tables and data, including the quizzes and equipment questionnaires.

## 1. Import the database

Import `athletiq_DB.sql` into your local MySQL 8.4 server.
The export includes the commands to create and select `defaultdb`, then restore
its tables and data. You do not need to create the database first.

## 2. Set up the connection

Create `server/.env` using this example and enter your local MySQL details:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password
DB_NAME=defaultdb
JWT_SECRET=your_local_secret
PORT=3000
```

For a local connection without TLS, remove the `fs` import in
`server/config/db.js` and replace only the `mysql.createConnection` block with:

```js
const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  port: process.env.DB_PORT,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});
```

Keep the remaining code. The Aiven `ca.pem` certificate is not needed for this setup.

## 3. Run the project

From the project root:

```bash
npm ci
npm ci --prefix server
npm ci --prefix client
npm run dev
```

Open `http://localhost:8080`. Keep the API on port 3000.
You can create Athlete and Expert accounts from the registration page.
Athletes can use the imported published quizzes. Each expert manages only their
own quizzes, so a new expert account starts with an empty quiz list.

## 4. Clone and start from GitHub

Install Git and Node.js 24 with npm. This project was tested with Node.js 24.18.
Once the connection is configured as described above, run:

```bash
git clone https://github.com/Clem28L/athletiq.git
cd athletiq
npm ci
npm ci --prefix server
npm ci --prefix client
npm run dev
```

Open `http://localhost:8080`. The API runs on `http://localhost:3000`.
Keep the terminal open. Press `Ctrl+C` to stop both services.

To run the services separately, use two terminals from the project root:

```bash
# First terminal
npm run server

# Second terminal
npm run client
```

To check the production build:

```bash
npm run build --prefix client
```

If the page cannot connect to the server, check that both services are still
running and that ports 3000 and 8080 are available.
