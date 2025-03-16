import express from 'express';
import dotenv from 'dotenv';
dotenv.config();
import usersRouter from './routes/user';
import foldersRouter from './routes/folders';
import videosRouter from './routes/videos';
import keypointsRouter from './routes/keypoints'
import messagesRouter from './routes/messages';
import quizRouter from './routes/quiz'
import notesRouter from './routes/notes'
import summaryRouter from './routes/summary'
import cors from 'cors';
import { requireAuth } from '@clerk/express'

 
const app = express();

app.use('/users/webhook', express.raw({ type: 'application/json' }));

app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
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
app.use('/folders', foldersRouter);
app.use('/folders/:folderId/videos', videosRouter);
app.use('/folders/:folderId/videos/:videoId/keypoints', keypointsRouter);
app.use('/folders/:folderId/videos/:videoId/messages', messagesRouter);
app.use('/folders/:folderId/videos/:videoId/quiz', quizRouter);
app.use('/folders/:folderId/videos/:videoId/notes', notesRouter);
app.use('/folders/:folderId/videos/:videoId/summary', summaryRouter);
 



const port = process.env.PORT || 3001;
app.listen(port, () => {
    console.log(`Server is running on port ${port}...`);
})
  