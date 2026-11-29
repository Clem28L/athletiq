const jwt = require("jsonwebtoken");

// Check that the request contains a valid token
function verifyToken(req, res, next) {
  const header = req.headers["authorization"];

  // No token → access denied
  if (!header) {
    return res.status(401).json({ error: "Authentication token required." });
  }

  // Format: "Bearer eyJhbGc..." → keep only the token
  const token = header.split(" ")[1];

  try {
    // Check the token and attach its data to req.user
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next(); // OK, continue
  } catch (err) {
    res.status(401).json({ error: "Invalid authentication token." });
  }
}

function requireRole(role) {
  return (req, res, next) => {
    // Security: deny access if the user is not logged in
    if (!req.user) {
      return res.status(401).json({ error: "Please log in." });
    }

    // Check the role
    if (req.user.role !== role) {
      return res.status(403).json({ error: "Access denied." });
    }

    next();
  };
}

module.exports = { verifyToken, requireRole };
