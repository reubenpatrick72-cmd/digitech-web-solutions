
require("dotenv").config();

const pool = require("./config/database");

async function testDatabase() {
  try {
    const result = await pool.query(
      "SELECT NOW() AS current_time, current_database() AS database_name"
    );

    console.log("DATABASE CONNECTION SUCCESSFUL!");
    console.log("Database:", result.rows[0].database_name);
    console.log("Server time:", result.rows[0].current_time);
  } catch (error) {
    console.error("DATABASE CONNECTION FAILED:");
    console.error(error.message);
  } finally {
    await pool.end();
  }
}

testDatabase();
