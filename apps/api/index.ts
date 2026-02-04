import express from 'express';
import dotenv from 'dotenv';
dotenv.config();
import logger from './lib/logger';



import cors from 'cors';
import { requireAuth } from '@clerk/express'
import webhooksRouter from './routes/webhooks';
import userRouter from './routes/user/route';
import categoriesRouter from './routes/categories/routes';
import CollectionsRouter from './routes/collections/route';
import VideosRouter from './routes/videos/route';
import notificationsRouter from './routes/notifications/routes';
import roadmapRouter from './routes/roadmap/routes';
import timestampNotesRouter from './routes/timeStampNotes/route';
import messagesRouter from './routes/messages/route';
import breakdownRouter from './routes/breakdown/routes';
import quizRouter from './routes/quiz/routes'; // NEW implementation
import readingsRouter from './routes/readings/routes';
import notesRouter from './routes/notes/routes';
import goalsRouter from './routes/goals/routes';

const app = express();
 
app.use('/webhooks', express.raw({ type: 'application/json' }), webhooksRouter);

app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true
}));


app.get('/', async (req, res) => {
    res.status(401).send('Please authenticate yourself first')
})

app.get('/home', async (req, res) => {
    res.send('Hello World');
})



app.use(requireAuth())


app.use(express.json());
app.use('/user', userRouter);
app.use('/categories', categoriesRouter);
app.use('/collections', CollectionsRouter);
app.use('/videos', VideosRouter);
app.use('/goals', goalsRouter);
app.use('/notifications', notificationsRouter);
app.use('/roadmaps', roadmapRouter);
app.use('/', timestampNotesRouter);
app.use('/', messagesRouter);
app.use('/', breakdownRouter);
app.use('/', quizRouter); // Quiz routes: GET/POST /videos/:videoId/quiz
app.use('/', readingsRouter); // Readings routes: GET/POST /videos/:videoId/readings
app.use('/', notesRouter); // Notes routes: GET/PUT /videos/:videoId/notes







const port = process.env.PORT || 3001;
app.listen(port, () => {
    logger.info(`Server is running on port ${port}...`);
})
  