import express from 'express';
import dotenv from 'dotenv';
dotenv.config();
import usersRouter from './routes/user';
import collectionsRouter from './routes/collections';
import videosRouter from './routes/videos';
import keypointsRouter from './routes/keypoints'
import messagesRouter from './routes/messages';
import quizRouter from './routes/quiz'
import notesRouter from './routes/notes'
import summaryRouter from './routes/summary'
import cors from 'cors';
import { requireAuth } from '@clerk/express'
import goalsRouter from './routes/learningGoals';
import webhooksRouter from './routes/webhooks'; 
import timestampNotesRouter from './routes/timestampNotes';
 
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
app.use('/user', usersRouter);
app.use('/goals', goalsRouter);
app.use('/collections', collectionsRouter);
app.use('/collections/:collectionId/videos', videosRouter);
app.use('/collections/:collectionId/videos/:videoId/keypoints', keypointsRouter);
app.use('/collections/:collectionId/videos/:videoId/timeStampNotes', timestampNotesRouter);
app.use('/collections/:collectionId/videos/:videoId/messages', messagesRouter);
app.use('/collections/:collectionId/videos/:videoId/quiz', quizRouter);
app.use('/collections/:collectionId/videos/:videoId/notes', notesRouter);
app.use('/collections/:collectionId/videos/:videoId/summary', summaryRouter);
 



const port = process.env.PORT || 3001;
app.listen(port, () => {
    console.log(`Server is running on port ${port}...`);
})
  