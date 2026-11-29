const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

// SIGN UP
exports.register = async (req, res) => {
  const { name, email, password, role } = req.body || {};

  // Check that no required field is empty
  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: "Enter your name, email and password, then choose a role." });
  }

  if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
    return res.status(400).json({ error: "Enter a name of 1 to 100 characters." });
  }
  if (
    typeof email !== "string" ||
    email.trim().length > 150 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return res.status(400).json({ error: "Enter a valid email address." });
  }
  if (typeof password !== "string" || password.length < 8) {
    return res.status(400).json({ error: "Password must contain at least 8 characters." });
  }
  // bcrypt uses at most 72 bytes of a password.
  if (Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ error: "Password is too long. Try a shorter password." });
  }
  if (role !== "athlete" && role !== "expert") {
    return res.status(400).json({ error: "Choose Athlete or Expert." });
  }

  // Hash the password
  let hash;
  try {
    hash = await bcrypt.hash(password, 10);
  } catch (err) {
    return res.status(500).json({ error: "Unable to create the account." });
  }

  // Insert the user into the database
  db.query(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
    [name.trim(), email.trim(), hash, role],
    (err, result) => {
      if (err) {
        if (err.code === "ER_DUP_ENTRY") {
          return res.status(409).json({ error: "This email address is already registered. Log in or use another email address." });
        }
        return res.status(500).json({ error: "Unable to create the account." });
      }

      res.json({ message: "Account created.", id: result.insertId });
    },
  );
};

// LOG IN
exports.login = (req, res) => {
  const { email, password } = req.body || {};

  if (
    typeof email !== "string" || !email.trim() ||
    typeof password !== "string" || !password
  ) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  // Find the user by email
  db.query(
    "SELECT * FROM users WHERE email = ?",
    [email.trim()],
    async (err, results) => {
      if (err) {
        return res.status(500).json({ error: "Unable to log in." });
      }

      if (results.length === 0) {
        return res.status(401).json({ error: "Email or password is incorrect. Please check both and try again." });
      }

      const user = results[0];

      try {
        // Compare the entered password with the stored hash
        const ok = await bcrypt.compare(password, user.password_hash);

        if (!ok) {
          return res.status(401).json({ error: "Email or password is incorrect. Please check both and try again." });
        }

        // Create the token (valid for 2 hours)
        const token = jwt.sign(
          { id_user: user.id_user, role: user.role },
          process.env.JWT_SECRET,
          { expiresIn: "2h" },
        );

        res.json({
          message: "Logged in.",
          token: token,
          user: { id: user.id_user, name: user.name, role: user.role },
        });
      } catch (err) {
        return res.status(500).json({ error: "Unable to log in." });
      }
    },
  );
};

// LOGGED-IN PROFILE (used after verifyToken)
exports.me = (req, res) => {
  res.json({ message: "Logged in.", user: req.user });
};
