// Must be the first import: ES imports are hoisted (tsx/esbuild), so a later
// dotenv.config() call would run after modules that read env at load time
// (db/index.ts, routes/videos/middleware.ts).
import 'dotenv/config';
import express from 'express';
import logger from './lib/logger';



import cors from 'cors';
import { attachLocalUser, getLocalUser } from './middleware/auth';
import { demoModeGuard } from './middleware/demoMode';
import { isDemoMode } from './lib/demoMode';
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
import { refreshDemoDatesRoute } from './routes/demo/route';

const app = express();

app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true
}));

// Read-only demo: the nightly date refresh (Vercel Cron) is the one write it allows. It checks
// for demo mode and the cron secret itself, so it comes before the guard (routes/demo/route.ts).
app.get('/demo/refresh-dates', refreshDemoDatesRoute);

// Read-only demo (DEMO_MODE=true): refuse every write and model call with a 403.
app.use(demoModeGuard);


app.get('/home', async (req, res) => {
    res.send('Hello World');
})



// Single-user app: every request runs as the local user (see middleware/auth.ts)
app.use(attachLocalUser as any);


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


 




const port = Number(process.env.PORT) || 3001;
// There is no authentication, so listen on localhost only unless HOST says otherwise.
const host = process.env.HOST || '127.0.0.1';

async function start() {
    const user = await getLocalUser();
    logger.info(`Local user: ${user.id}`);
    if (isDemoMode()) logger.info('Demo mode: read-only, model calls disabled');

    app.listen(port, host, async () => {
        if (!isDemoMode()) {
            const cleaned = await cleanupOrphanedTasks();
            if (cleaned > 0) logger.info(`Cleaned up ${cleaned} orphaned processing tasks`);
        }
        logger.info(`Server is running on http://${host}:${port}`);
    });
}

// On Vercel the app runs as a function (the default export below) and Vercel serves it;
// everywhere else (pnpm dev, node dist/index.js) it listens itself.
if (!process.env.VERCEL) {
    start().catch((error) => {
        logger.error(`Could not start: ${error instanceof Error ? error.message : error}. Is the database running and migrated (pnpm db:up && pnpm db:migrate)?`);
        process.exit(1);
    });
}

export default app;
