import { sql } from '@vercel/postgres';


// Create user

interface User {clerkId: string;email: string;username: string | null;firstName: string | null;lastName: string | null;createdAt: string;}
export async function createUser(user: User) {

    console.log(`${user.clerkId}, ${user.email}, ${user.firstName}, ${user.lastName}`)
    return await sql`
    INSERT INTO users (clerk_id, email, first_name, last_name)
    VALUES (${user.clerkId}, ${user.email}, ${user.firstName}, ${user.lastName})  
    `;
}

export async function getUserById(clerkId: string) {
  try {
    const user = await sql`
      SELECT 
        u.*,
        COUNT(DISTINCT f.id)::integer as folderCount,
        COUNT(DISTINCT v.id)::integer as videoCount
      FROM users u
      LEFT JOIN folders f ON u.clerk_id = f.user_id
      LEFT JOIN videos v ON u.clerk_id = v.user_id
      WHERE u.clerk_id = ${clerkId}
      GROUP BY u.clerk_id, u.email, u.first_name, u.last_name, u.created_at
    `;
    return user.rows[0];
  } catch (error) {
    console.error('Error fetching user:', error);
    throw error;
  }
}



export async function createUserSubscription(clerkId: string, stripeCustomerId: string) {
  return await sql`
      UPDATE users 
      SET stripe_customer_id = ${stripeCustomerId},
          subscription = 'pro',
          status = 'active'
      WHERE clerk_id = ${clerkId}
      RETURNING clerk_id, stripe_customer_id, subscription, status
  `;
}


//function to update user subscription
export async function updateUserSubscription(
  stripeCustomerId: string, 
  subscription: 'free' | 'pro', 
  status: 'active' | 'cancelled' | 'inactive'
) {
  return await sql`
      UPDATE users 
      SET subscription = ${subscription},
          status = ${status}
      WHERE stripe_customer_id = ${stripeCustomerId}
      RETURNING clerk_id, subscription, status
  `;
}



//folders Queries

export async function getFolderById(folderId: string, userId: string) { 
    return await sql`
        SELECT id, title, description, created_at
        FROM folders 
        WHERE id = ${folderId} AND user_id = ${userId}
    `;
}

export async function getFoldersByUserId(userId: string) {
    return await sql`
        SELECT id, title, description, created_at
        FROM folders 
        WHERE user_id = ${userId}
        ORDER BY created_at ASC
    `;
}

export async function createFolder(userId: string, title: string, description: string | null) {
    console.log(`${userId}, ${title}, ${description}`)
    return await sql`
        INSERT INTO folders (user_id, title, description)
        VALUES (${userId}, ${title}, ${description})
        RETURNING id, title, description, created_at
    `;
}

export async function updateFolder(folderId: string, userId: string, title: string, description: string | null) {
    return await sql`
        UPDATE folders 
        SET title = ${title}, description = ${description}
        WHERE id = ${folderId} AND user_id = ${userId}
        RETURNING id, title, description, created_at
    `;
}

export async function deleteFolder(folderId: string, userId: string) {
    return await sql`
        DELETE FROM folders 
        WHERE id = ${folderId} AND user_id = ${userId}
    `;
}




// video queries

export async function getVideoById(videoId: string, folderId: string, userId: string) {
    return await sql`
        SELECT id, title, description, created_at, youtube_video_id
        FROM videos 
        WHERE id = ${videoId} 
        AND folder_id = ${folderId} 
        AND user_id = ${userId}
    `;
}

export async function getVideosByFolder(folderId: string, userId: string) {
    return await sql`
        SELECT id, title, description, created_at
        FROM videos 
        WHERE folder_id = ${folderId} 
        AND user_id = ${userId}
        ORDER BY created_at ASC
    `;
}

export async function createVideo(userId: string, folderId: string, title: string, description: string | null, youtubeVideoId: string) {
    return await sql`
        INSERT INTO videos (user_id, folder_id, title, description, youtube_video_id, created_at)
        VALUES (${userId}, ${folderId}, ${title}, ${description}, ${youtubeVideoId}, NOW())
        RETURNING id, title, description,  created_at
    `;
}


export async function updateVideo(videoId: string, folderId: string, userId: string, title: string, description: string | null) {
    return await sql`
        UPDATE videos 
        SET title = ${title}, description = ${description}
        WHERE id = ${videoId} 
        AND folder_id = ${folderId} 
        AND user_id = ${userId}
        RETURNING id, title, description, created_at
    `;
}

export async function deleteVideo(videoId: string, folderId: string, userId: string) {
    return await sql`
        DELETE FROM videos 
        WHERE id = ${videoId} 
        AND folder_id = ${folderId} 
        AND user_id = ${userId}
    `;
}



// keypoints

export async function getKeypointsByVideo(userId: string, folderId: string, videoId: string) {
    return await sql`
      SELECT k.keypoints, v.youtube_video_id
      FROM keypoints k
      JOIN videos v ON k.video_id = v.id
      WHERE v.id = ${videoId}
        AND v.user_id = ${userId}
        AND v.folder_id = ${folderId}
    `;
}


export async function saveKeypoints(videoId: number, keypoints: unknown) {
    return await sql`
      INSERT INTO keypoints (video_id, keypoints)
      VALUES (${videoId}, ${JSON.stringify(keypoints)})
      ON CONFLICT (video_id)
      DO UPDATE SET keypoints = ${JSON.stringify(keypoints)}
    `;
}





// messages

/**
 * Returns up to 10 messages, newest first.
 * If messageId=0, fetch the 10 newest. 
 * Otherwise, fetch 10 messages older than messageId.
 */
export async function getMessages(
    userId: string,
    folderId: string,
    videoId: string,
    messageId: number
  ) {
    if (messageId === 0) {
      // Fetch the newest 10 by ID, then return them in ascending order
      return await sql<{
        id: number;
        isUserMessage: boolean;
        message: string;
      }[]>`
        SELECT *
        FROM (
          SELECT 
            m.id,
            m.is_user_message AS "isUserMessage",
            m.message
          FROM messages m
          JOIN videos v ON v.id = m.video_id
          WHERE v.id = ${videoId}
            AND v.user_id = ${userId}
            AND v.folder_id = ${folderId}
          ORDER BY m.id DESC
          LIMIT 10
        ) AS sub
        ORDER BY sub.id ASC
      `;
    } else {
      // Fetch 10 messages older than messageId in descending order
      return await sql<{
        id: number;
        isUserMessage: boolean;
        message: string;
      }[]>`
        SELECT 
          m.id,
          m.is_user_message AS "isUserMessage",
          m.message
        FROM messages m
        JOIN videos v ON v.id = m.video_id
        WHERE v.id = ${videoId}
          AND v.user_id = ${userId}
          AND v.folder_id = ${folderId}
          AND m.id < ${messageId}
        ORDER BY m.id ASC
        LIMIT 10
      `;
    }
}




export async function storeMessage(videoId: string,message: string,isUserMessage: boolean) {
  return await sql`
    INSERT INTO messages (video_id, message, is_user_message)
    VALUES (${videoId}, ${message}, ${isUserMessage})
    RETURNING id, video_id, message, is_user_message
  `;
}




//quiz
export interface QuizQuestion {
  id: number;
  question: string;
  choices: { choiceIndex: number; choice: string }[];
  correctAnswer: number;
  userAnswer: number | null;
}
export async function saveQuiz(videoId: string,questions: QuizQuestion[],difficulty: string,score: number,submitted: boolean) {
  return await sql`
    INSERT INTO quiz (video_id, questions, difficulty, score, submitted)
    VALUES (${videoId}, ${JSON.stringify(questions)}, ${difficulty}, ${score}, ${submitted})
    RETURNING *
  `;
}


export async function getQuizByVideo(userId: string, folderId: string, videoId: string) {
  return await sql`
    SELECT q.*
    FROM quiz q
    JOIN videos v ON v.id = q.video_id
    WHERE v.id = ${videoId}
      AND v.user_id = ${userId}
      AND v.folder_id = ${folderId}
  `;
}


export async function updateQuizAnswers(videoId: string,questions: QuizQuestion[],score: number,submitted: boolean) {
  return await sql`
    UPDATE quiz
    SET 
      questions = ${JSON.stringify(questions)},
      score = ${score},
      submitted = ${submitted}
    WHERE video_id = ${videoId}
    RETURNING *
  `;
}






// Notes queries
export async function getNotesByVideo(userId: string, folderId: string, videoId: string) {
  return await sql`
      SELECT n.notes
      FROM notes n
      JOIN videos v ON n.video_id = v.id
      WHERE v.id = ${videoId}
          AND v.user_id = ${userId}
          AND v.folder_id = ${folderId}
  `;
}

export async function saveNotes(videoId: string, notes: string) {
  return await sql`
      INSERT INTO notes (video_id, notes)
      VALUES (${videoId}, ${notes})
      RETURNING notes
  `;
}

export async function updateNotes(videoId: string, notes: string) {
  return await sql`
    UPDATE notes
    SET notes = ${notes}
    WHERE video_id = ${videoId}
    RETURNING notes
  `;
}




// summary queries
export async function getSummaryByVideo(userId: string, folderId: string, videoId: string) {
  return await sql`
      SELECT s.summary
      FROM summary s
      JOIN videos v ON s.video_id = v.id
      WHERE v.id = ${videoId}
          AND v.user_id = ${userId}
          AND v.folder_id = ${folderId}
  `;
}

export async function saveSummary(videoId: string, summary: string) {
  return await sql`
      INSERT INTO summary (video_id, summary)
      VALUES (${videoId}, ${summary})
      RETURNING summary
  `;
}


export async function updateSummary(videoId: string, summary: string) {
  return await sql`
    UPDATE summary
    SET summary = ${summary}
    WHERE video_id = ${videoId}
    RETURNING summary
  `;
}