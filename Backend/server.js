
require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const helmet = require('helmet');

const connectDB = require('./config/db');

const userRouter = require('./routes/userRouter');
const journalRouter = require('./routes/journalRouter');
const researchRouter = require('./routes/researchRouter');
const aiRouter = require('./routes/aiRouter');
const ragRouter = require('./routes/ragRouter');
const app = express();
const server = http.createServer(app);

app.use(express.json());

app.use(cors({
    origin: true,
    credentials: true
}));

app.use(helmet());

app.use('/api', userRouter);
app.use('/api/journals', journalRouter);
app.use('/api/research', researchRouter);
app.use('/chat', aiRouter);
app.use('/api/rag', ragRouter);
app.get('/', (req, res) => {
    res.send('CosmoVerse Backend is Running');
});

const io = new Server(server, {
    cors: {
        origin: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        credentials: true
    }
});

app.set('io', io);

io.use((socket, next) => {
    try {
        const token = socket.handshake.auth?.token;

        if (!token) {
            return next(new Error('Login First'));
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        socket.user = decoded;

        next();

    } catch (error) {
        next(new Error('Authentication Failed'));
    }
});

io.on('connection', (socket) => {

    const userId = String(socket.user.id);

    socket.join(`user:${userId}`);

    console.log('Socket Connected:', socket.id);
    console.log('User Room Joined:', `user:${userId}`);

    socket.on('disconnect', () => {
        console.log('Socket Disconnected:', socket.id);
    });

});

const startServer = async () => {
    try {
        await connectDB();
        const PORT= process.env.PORT || 1100;
        server.listen(PORT,'0.0.0.0', () => {
            console.log(
                `CosmoVerse Server running on port ${process.env.PORT || 1100}`
            );
        });

    } catch (error) {
        console.log('Server Error:', error.message);
        process.exit(1);
    }
};

startServer();
