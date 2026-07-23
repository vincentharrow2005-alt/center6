const express = require('express');
const app = express();
const router = express.Router();
router.use((req, res, next) => {
    console.log("req.path:", req.path);
    console.log("req.originalUrl:", req.originalUrl);
    console.log("req.url:", req.url);
    res.send("OK");
});
router.post('/login.php', (req, res) => res.send("login"));
app.use('/api', router);
const request = require('supertest');
request(app).post('/api/login.php').end((err, res) => {
    process.exit(0);
});
