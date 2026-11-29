//Imports
const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const testRoutes = require("./routes/test");
const quizRoutes = require("./routes/quizz");
const optionRoutes = require("./routes/options");
const questionRoutes = require("./routes/questions");
const equipmentRoutes = require("./routes/equipment");
const nutritionRoutes = require("./routes/nutrition");
const athleteProfileRoutes = require("./routes/athleteProfile");
require("dotenv").config();
require("./config/db");

//Create the server
const app = express();
const port = process.env.PORT || 3000;
//Middleware
app.use(cors());
app.use(express.json());
//Routes
app.use("/api/auth", authRoutes);
app.use("/api/test", testRoutes);
app.use("/api/quizzes", quizRoutes);
app.use("/api/questions", questionRoutes);
app.use("/api/equipment", equipmentRoutes);
app.use("/api/nutrition", nutritionRoutes);
app.use("/api/athlete/profile", athleteProfileRoutes);
app.use("/api", optionRoutes);

//Start the server
app.listen(port, () => {
  console.log("Serveur sur http://localhost:" + port);
});
