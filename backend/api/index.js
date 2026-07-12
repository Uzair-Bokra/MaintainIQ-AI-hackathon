// Vercel serverless entry point — just re-exports the Express app.
// Vercel wraps this as a function handler automatically for any request
// matched by vercel.json's rewrites.
module.exports = require("../server");
