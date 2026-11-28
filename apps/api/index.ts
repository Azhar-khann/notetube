// Must be the first import: ES imports are hoisted (tsx/esbuild), so a later
// dotenv.config() call would run after modules that read env at load time
// (db/index.ts, routes/videos/middleware.ts).
import 'dotenv/config';
import express from 'express';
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
import generationTasksRouter from './routes/generation-tasks/routes';
import { cleanupOrphanedTasks } from './routes/generation-tasks/db';
import { requireProcessedVideo } from './shared/middleware/requireProcessedVideo';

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
// Block requests to these routes if the video is not yet processed
app.use(
    ['/videos/:videoId/messages', '/videos/:videoId/breakdown',
     '/videos/:videoId/quiz', '/videos/:videoId/readings', '/videos/:videoId/notes'],
    requireProcessedVideo as any
);
app.use('/', messagesRouter);
app.use('/', breakdownRouter);
app.use('/', quizRouter); // Quiz routes: GET/POST /videos/:videoId/quiz
app.use('/', readingsRouter); // Readings routes: GET/POST /videos/:videoId/readings
app.use('/', notesRouter); // Notes routes: GET/PUT /videos/:videoId/notes
app.use('/generation-tasks', generationTasksRouter);


 




const port = process.env.PORT || 3001;
app.listen(port, async () => {
    const cleaned = await cleanupOrphanedTasks();
    if (cleaned > 0) logger.info(`Cleaned up ${cleaned} orphaned processing tasks`);
    logger.info(`Server is running on port ${port}...`);
})
  