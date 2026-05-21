const express = require('express');
const dotenv = require('dotenv');
const tokenBucket = require('./rate-limiter/tokenBucket');
const app = express();
dotenv.config();

app.use(express.json());
app.use(tokenBucket);

const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.send('Server is LIVE!')
})

app.get('/rate-limit', (req, res) => {
    res.json({
        status: true,
        message:'API Working !'
    })
})

app.listen(PORT, () => {
 console.log("Server is running at port: ", PORT)
})
