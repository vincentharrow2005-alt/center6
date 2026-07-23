const express = require('express');
const app = express();
app.set('trust proxy', true);
app.get('/', (req, res) => {
    res.json({ secure: req.secure, protocol: req.protocol });
});
const server = app.listen(3001, () => {
    const request = require('supertest');
    request(app).get('/').set('X-Forwarded-Proto', 'https').end((err, res) => {
        console.log(res.body);
        server.close();
        process.exit(0);
    });
});
