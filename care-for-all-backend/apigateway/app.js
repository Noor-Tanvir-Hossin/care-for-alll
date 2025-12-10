import express from 'express';
import expressProxy from 'express-http-proxy';

const app = express()


app.use('/', expressProxy('http://localhost:5001'))
app.use('/campeign', expressProxy('http://localhost:5002'))
app.use('/payment', expressProxy('http://localhost:5003'))
app.use('/pledge', expressProxy('http://localhost:5004'))
app.use('/total', expressProxy('http://localhost:5005'))


app.listen(5000, () => {
    console.log('Gateway server listening on port 5000')
})