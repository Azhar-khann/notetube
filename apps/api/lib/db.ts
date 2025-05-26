import { sql } from '@vercel/postgres';


// Create user

interface User {clerkId: string;email: string;username: string | null;firstName: string | null;lastName: string | null}
export async function createUser(user: User) {
    return await sql`
    INSERT INTO users (clerk_id, email, first_name, last_name)
    VALUES (${user.clerkId}, ${user.email}, ${user.firstName}, ${user.lastName})  
    `;
}

export async function getUserById(clerkId: string) {
  try {
    const user = await sql`
      SELECT 
        u.clerk_id,
        u.email,
        u.first_name as "firstName",
        u.last_name as "lastName",
        u.subscription,
        u.status,
        u.lemonsqueezy_customer_id,
        u.created_at,
        COUNT(DISTINCT f.id)::integer as "collectionCount",
        COUNT(DISTINCT v.id)::integer as "videoCount"
      FROM users u
      LEFT JOIN collections f ON u.clerk_id = f.user_id
      LEFT JOIN videos v ON u.clerk_id = v.user_id
      WHERE u.clerk_id = ${clerkId}
      GROUP BY u.clerk_id, u.email, u.first_name, u.last_name, u.subscription, u.status, u.lemonsqueezy_customer_id, u.created_at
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
      SET lemonsqueezy_customer_id = ${stripeCustomerId},
          subscription = 'pro',
          status = 'active'
      WHERE clerk_id = ${clerkId}
      RETURNING clerk_id, lemonsqueezy_customer_id, subscription, status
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
      WHERE lemonsqueezy_customer_id = ${stripeCustomerId}
      RETURNING clerk_id, subscription, status
  `;
}



//collections Queries

//get specfic collection data
export async function getcollectionById(collectionId: string, userId: string) { 
  return await sql`
      SELECT 
          c.id, 
          c.title, 
          c.description, 
          c.created_at,
          c.pinned,
          COUNT(DISTINCT v.id)::integer as "videoCount",
          jsonb_build_object(
            'totalSubmittedQuizzes', COUNT(DISTINCT CASE WHEN q.submitted = true THEN q.video_id END)::integer,
            'totalScore', COALESCE(SUM(q.score), 0)::integer,
            'totalQuestions', COALESCE(SUM(jsonb_array_length(q.questions::jsonb)), 0)::integer,
            'totalQuestionsSubmitted', COALESCE(SUM(CASE WHEN q.submitted = true THEN jsonb_array_length(q.questions::jsonb) ELSE 0 END), 0)::integer
          ) as quiz,
          cn.notes as "collectionNotes"
      FROM collections c
      LEFT JOIN videos v ON c.id = v.collection_id
      LEFT JOIN quiz q ON v.id = q.video_id
      LEFT JOIN collection_notes cn ON c.id = cn.collection_id
      WHERE c.id = ${collectionId} AND c.user_id = ${userId}
      GROUP BY c.id, c.title, c.description, c.created_at, c.pinned, cn.notes, cn.created_at
  `;
}

export async function getcollectionsByUserId(userId: string) {
  return await sql`
      SELECT 
          f.id, 
          f.title, 
          f.description, 
          f.created_at,
          f.pinned,
          COUNT(v.id)::integer as videoCount
      FROM collections f
      LEFT JOIN videos v ON f.id = v.collection_id
      WHERE f.user_id = ${userId}
      GROUP BY f.id, f.title, f.description, f.created_at
      ORDER BY f.created_at DESC
  `;
}


export async function getPaginatedCollectionsByUserId(userId: string, page: number = 1, limit: number = 12,searchTerm: string = '',sortBy: string = 'recent') {
  // Calculate offset based on page and limit
  const offset = (page - 1) * limit;
  
  // Build SQL query dynamically based on conditions
  let query = `
    SELECT 
      f.id, 
      f.title, 
      f.description, 
      f.created_at,
      f.pinned,
      COUNT(v.id)::integer as "videoCount"
    FROM collections f
    LEFT JOIN videos v ON f.id = v.collection_id
    WHERE f.user_id = $1
  `;
  
  // Add search condition if needed
  if (searchTerm) {
    query += ` AND (LOWER(f.title) LIKE LOWER($2) OR LOWER(f.description) LIKE LOWER($2))`;
  }
  
  // Add grouping
  query += ` GROUP BY f.id, f.title, f.description, f.created_at, f.pinned`;
  
  // Add sort order
  switch (sortBy) {
    case 'a-z':
      query += ` ORDER BY f.title ASC`;
      break;
    case 'z-a':
      query += ` ORDER BY f.title DESC`;
      break;
    case 'oldest':
      query += ` ORDER BY f.created_at ASC`;
      break;
    case 'recent':
    default:
      query += ` ORDER BY f.created_at DESC`;
      break;
  }
  
  // Add pagination
  query += ` LIMIT $${searchTerm ? 3 : 2} OFFSET $${searchTerm ? 4 : 3}`;
  // Set up parameters
  const params = searchTerm ? [userId, `%${searchTerm}%`, limit, offset] : [userId, limit, offset];
  // Get paginated collections
  const collections = await sql.query(query, params);
  
  // Build count query
  let countQuery = `
    SELECT COUNT(DISTINCT f.id) as total
    FROM collections f
    WHERE f.user_id = $1
  `;
  
  // Add search condition if needed
  if (searchTerm) {
    countQuery += ` AND (LOWER(f.title) LIKE LOWER($2) OR LOWER(f.description) LIKE LOWER($2))`;
  }
  
  // Get total count
  const countParams = searchTerm ? [userId, `%${searchTerm}%`] : [userId];
  const totalCount = await sql.query(countQuery, countParams);

  const pinnedCollectionQuery = `
  SELECT 
    f.id, 
    f.title, 
    f.description, 
    f.created_at,
    f.pinned,
    COUNT(v.id)::integer as "videoCount"
  FROM collections f
  LEFT JOIN videos v ON f.id = v.collection_id
  WHERE f.user_id = $1 AND f.pinned = true
  GROUP BY f.id, f.title, f.description, f.created_at, f.pinned
  LIMIT 1
`;
const pinnedResult = await sql.query(pinnedCollectionQuery, [userId]);
const pinnedCollection = pinnedResult.rows.length > 0 ? pinnedResult.rows[0] : null;
  
  // Safely access total count and row count with nullish coalescing
  const total = parseInt(totalCount.rows[0]?.total ?? '0');
  const rowCount = collections.rowCount ?? 0;
  
  return {
    pinnedCollection,
    collections: collections.rows,
    total: total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    hasMore: offset + rowCount < total
  };
}


export async function createcollection(userId: string, title: string, description: string | null) {
    return await sql`
        INSERT INTO collections (user_id, title, description)
        VALUES (${userId}, ${title}, ${description})
        RETURNING id, title, description, created_at
    `;
}

export async function updatecollection(collectionId: string, userId: string, title: string, description: string | null) {
  return await sql`
      UPDATE collections 
      SET title = ${title}, description = ${description}
      WHERE id = ${collectionId} AND user_id = ${userId}
      RETURNING id, title, description, created_at, pinned
  `;
}

export async function toggleCollectionPinned(collectionId: string, userId: string, pinned: boolean) {
  // If pinning this collection, unpin all other collections first
  if (pinned === true) {
    await sql`
      UPDATE collections 
      SET pinned = false
      WHERE user_id = ${userId} AND id != ${collectionId}
    `;
  }
  
  // Then update the pin status of the specific collection
  return await sql`
    UPDATE collections 
    SET pinned = ${pinned}
    WHERE id = ${collectionId} AND user_id = ${userId}
    RETURNING id, title, description, created_at, pinned
  `;
}


export async function deletecollection(collectionId: string, userId: string) {
    return await sql`
        DELETE FROM collections 
        WHERE id = ${collectionId} AND user_id = ${userId}
    `;
}


// collection_notes queries

//Get notes for a specific collection
 
export async function getcollectionNotes(userId: string, collectionId: string) {
  return await sql`
    SELECT fn.notes, fn.created_at as "createdAt"
    FROM collection_notes fn
    JOIN collections f ON fn.collection_id = f.id
    WHERE f.id = ${collectionId}
    AND f.user_id = ${userId}
  `;
}

// Save or update notes for a collection
export async function savecollectionNotes(collectionId: string, notes: string) {
  // First check if notes exist for this collection
  const existingNotes = await sql`
    SELECT id FROM collection_notes WHERE collection_id = ${collectionId}
  `;
  
  if (existingNotes.rows.length > 0) {
    // Update existing notes
    return await sql`
      UPDATE collection_notes
      SET notes = ${notes}, created_at = CURRENT_TIMESTAMP
      WHERE collection_id = ${collectionId}
      RETURNING notes, created_at as "createdAt"
    `;
  } else {
    // Insert new notes
    return await sql`
      INSERT INTO collection_notes (collection_id, notes, created_at)
      VALUES (${collectionId}, ${notes}, CURRENT_TIMESTAMP)
      RETURNING notes, created_at as "createdAt"
    `;
  }
} 



// learning goal queries



// Get all goals for a user
export async function getGoalsByUserIdPaginated(userId: string, page: number = 1) {
  const pageSize = 6; // Fixed page size
  const offset = (page - 1) * pageSize;
  
  // First get the paginated goals
  const goalsResult = await sql`
    SELECT 
      id,
      title,
      description,
      steps,
      to_char(target_date, 'YYYY-MM-DD') as "targetDate",
      created_at as "createdAt",
      updated_at as "updatedAt",
      pinned
    FROM learning_goals
    WHERE user_id = ${userId}
    ORDER BY pinned DESC, created_at DESC
    LIMIT ${pageSize} OFFSET ${offset}
  `;
  
  // Then get the total count for pagination metadata
  const countResult = await sql`
    SELECT COUNT(*) as total
    FROM learning_goals
    WHERE user_id = ${userId}
  `;
  
  const total = parseInt(countResult.rows[0].total);
  const totalPages = Math.ceil(total / pageSize);
  
  // Return structured response for React Query
  return {
    goals: goalsResult.rows,
    hasMore: page < totalPages,
  };
}

// Get a specific goal by ID
export async function getGoalById(goalId: string, userId: string) {
  return await sql`
    SELECT 
      id,
      title,
      description,
      steps,
      target_date as "targetDate",
      created_at as "createdAt",
      updated_at as "updatedAt",
      pinned
    FROM learning_goals
    WHERE id = ${goalId} AND user_id = ${userId}
  `;
}

// Create a new goal
export async function createGoal(
  userId: string,
  title: string,
  description: string,
  steps: any,
  targetDate?: string
) {
  return await sql`
    INSERT INTO learning_goals (
      user_id,
      title,
      description,
      steps,
      target_date,
      created_at,
      updated_at
    )
    VALUES (
      ${userId},
      ${title},
      ${description},
      ${steps}::jsonb,
      ${targetDate || null},
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    )
    RETURNING 
      id,
      title,
      description,
      steps,
      target_date as "targetDate",
      created_at as "createdAt",
      updated_at as "updatedAt",
      pinned
  `;
}

// Update an existing goal
export async function updateGoal(
  goalId: string,
  userId: string,
  data: {
    title?: string;
    description?: string;
    steps?: any;
    targetDate?: string;
  }
) {
  const { title, description, steps, targetDate } = data;
  
  return await sql`
    UPDATE learning_goals
    SET 
      title = COALESCE(${title}, title),
      description = COALESCE(${description}, description),
      steps = COALESCE(${steps}::jsonb, steps),
      target_date = COALESCE(${targetDate}, target_date),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ${goalId} AND user_id = ${userId}
    RETURNING 
      id,
      title,
      description,
      steps,
      target_date as "targetDate",
      created_at as "createdAt",
      updated_at as "updatedAt",
      pinned
  `;
}


export async function toggleGoalPinned(goalId: string, userId: string, pinned: boolean) {
  try {
    if (pinned) {
      // First, unpin any currently pinned goals
      await sql`
        UPDATE learning_goals
        SET pinned = false
        WHERE user_id = ${userId} AND pinned = true
      `;
      
      // Then pin the selected goal
      const result = await sql`
        UPDATE learning_goals
        SET 
          pinned = true,
          updated_at = NOW()
        WHERE id = ${goalId} AND user_id = ${userId}
        RETURNING id, title, description, steps, to_char(target_date, 'YYYY-MM-DD') as "targetDate", 
        created_at as "createdAt", updated_at as "updatedAt", pinned
      `;
      
      return result;
    } else {
      // Simply unpin the goal
      return await sql`
        UPDATE learning_goals
        SET 
          pinned = false,
          updated_at = NOW()
        WHERE id = ${goalId} AND user_id = ${userId}
        RETURNING id, title, description, steps, to_char(target_date, 'YYYY-MM-DD') as "targetDate", 
        created_at as "createdAt", updated_at as "updatedAt", pinned
      `;
    }
  } catch (error) {
    console.error('Error toggling goal pinned status:', error);
    throw error;
  }
}

// Update just the steps of a goal
export async function updateGoalSteps(
  goalId: string,
  userId: string,
  steps: any
) {
  return await sql`
    UPDATE learning_goals
    SET 
      steps = ${steps}::jsonb,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ${goalId} AND user_id = ${userId}
    RETURNING 
      id,
      title,
      description,
      steps,
      target_date as "targetDate",
      created_at as "createdAt",
      updated_at as "updatedAt",
      pinned
  `;
}

// Delete a goal
export async function deleteGoal(goalId: string, userId: string) {
  return await sql`
    DELETE FROM learning_goals
    WHERE id = ${goalId} AND user_id = ${userId}
  `;
}



// video queries

export async function getVideoById(videoId: string, collectionId: string, userId: string) {
  return await sql`
      SELECT id, title, description, created_at, youtube_video_id, duration_minutes as "durationMinutes"
      FROM videos 
      WHERE id = ${videoId} 
      AND collection_id = ${collectionId} 
      AND user_id = ${userId}
  `;
}

export async function getVideosByCollection(collectionId: string, userId: string) {
  return await sql`
      SELECT 
          id, 
          title, 
          description, 
          created_at,
          youtube_video_id,
          pinned,
          duration_minutes as "durationMinutes"
      FROM videos
      WHERE collection_id = ${collectionId} 
      AND user_id = ${userId}
      ORDER BY created_at DESC
  `;
}

export async function getPaginatedVideosByCollection(
  collectionId: string, 
  userId: string,
  page: number = 1, 
  limit: number = 10,
  searchTerm: string = '',
  sortBy: string = 'recent'
) {
  // Calculate offset
  const offset = (page - 1) * limit;
  
  // Build query
  let query = `
    SELECT 
      id, 
      title, 
      description, 
      created_at,
      youtube_video_id,
      pinned,
      duration_minutes as "durationMinutes"
    FROM videos v
    WHERE collection_id = $1 
    AND user_id = $2
  `;
  
  // Add search condition if needed
  if (searchTerm) {
    query += ` AND (LOWER(v.title) LIKE LOWER($3) OR LOWER(v.description) LIKE LOWER($3))`;
  }
  
  // Add sort order
  switch (sortBy) {
    case 'a-z':
      query += ` ORDER BY v.pinned DESC, v.title ASC`;
      break;
    case 'z-a':
      query += ` ORDER BY v.pinned DESC, v.title DESC`;
      break;
    case 'recent':
    default:
      query += ` ORDER BY v.created_at DESC`;
      break;
  }
  
  // Add pagination
  query += ` LIMIT $${searchTerm ? 4 : 3} OFFSET $${searchTerm ? 5 : 4}`;
  
  // Set up parameters
  const params = searchTerm ? 
    [collectionId, userId, `%${searchTerm}%`, limit, offset] : 
    [collectionId, userId, limit, offset];
  
  // Execute query
  const videos = await sql.query(query, params);
  
  // Build count query for total
  let countQuery = `
    SELECT COUNT(*) as total
    FROM videos v
    WHERE v.collection_id = $1
    AND v.user_id = $2
  `;
  
  // Add search condition to count query if needed
  if (searchTerm) {
    countQuery += ` AND (LOWER(v.title) LIKE LOWER($3) OR LOWER(v.description) LIKE LOWER($3))`;
  }
  
  // Execute count query
  const countParams = searchTerm ? 
    [collectionId, userId, `%${searchTerm}%`] : 
    [collectionId, userId];
  const totalCount = await sql.query(countQuery, countParams);
  
  // Get pinned video separately
  const pinnedVideoQuery = `
  SELECT 
    v.id, 
    v.title, 
    v.description, 
    v.created_at,
    v.pinned,
    v.duration_minutes as "durationMinutes",
    q.submitted as "quizSubmitted"
  FROM videos v
  LEFT JOIN quiz q ON v.id = q.video_id
  WHERE v.collection_id = $1 
  AND v.user_id = $2
  AND v.pinned = true
  LIMIT 1
`;
  
  const pinnedResult = await sql.query(pinnedVideoQuery, [collectionId, userId]);
  const pinnedVideo = pinnedResult.rows.length > 0 ? pinnedResult.rows[0] : null;
  
  // Calculate pagination metrics
  const total = parseInt(totalCount.rows[0]?.total ?? '0');
  const rowCount = videos.rowCount ?? 0;
  
  // Return structured response
  return {
    pinnedVideo,
    videos: videos.rows,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    hasMore: offset + rowCount < total
  };
}


export async function getVideoCreationDatesByUser(userId: string) {
  return await sql`
    SELECT 
      created_at
    FROM videos 
    WHERE user_id = ${userId}
      AND EXTRACT(MONTH FROM created_at) = EXTRACT(MONTH FROM CURRENT_DATE)
      AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM CURRENT_DATE)
    ORDER BY created_at ASC
  `;
}
 
export async function createVideo(userId: string, collectionId: string, title: string, description: string | null, youtubeVideoId: string,timestamp: string, durationMinutes: number) {
    return await sql`
        INSERT INTO videos (user_id, collection_id, title, description, youtube_video_id, created_at, duration_minutes)
        VALUES (${userId}, ${collectionId}, ${title}, ${description}, ${youtubeVideoId}, ${timestamp}::timestamptz, ${durationMinutes})
        RETURNING id, title, description,  created_at, duration_minutes
    `;
}


export async function updateVideo(videoId: string, collectionId: string, userId: string, title: string, description: string | null) {
  return await sql`
      UPDATE videos 
      SET title = ${title}, description = ${description}
      WHERE id = ${videoId} 
      AND collection_id = ${collectionId} 
      AND user_id = ${userId}
      RETURNING id, title, description, created_at, pinned, youtube_video_id
  `;
}

export async function toggleVideoPinned(videoId: string, collectionId: string, userId: string, pinned: boolean) {
  // If pinning this video, unpin all other videos in the same collection first
  if (pinned === true) {
    await sql`
      UPDATE videos 
      SET pinned = false
      WHERE collection_id = ${collectionId}
      AND user_id = ${userId}
      AND id != ${videoId}
    `;
  }
  
  // Then update the pin status of the specific video
  return await sql`
    UPDATE videos 
    SET pinned = ${pinned}
    WHERE id = ${videoId} 
    AND collection_id = ${collectionId} 
    AND user_id = ${userId}
    RETURNING id, title, description, created_at, pinned, youtube_video_id
  `;
}

export async function deleteVideo(videoId: string, collectionId: string, userId: string) {
    return await sql`
        DELETE FROM videos 
        WHERE id = ${videoId} 
        AND collection_id = ${collectionId} 
        AND user_id = ${userId}
    `;
}



// keypoints

export async function getKeypointsByVideo(userId: string, collectionId: string, videoId: string) {
    return await sql`
      SELECT k.keypoints, v.youtube_video_id
      FROM keypoints k
      JOIN videos v ON k.video_id = v.id
      WHERE v.id = ${videoId}
        AND v.user_id = ${userId}
        AND v.collection_id = ${collectionId}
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



// timestamp Notes

// Get all timestamped notes for a video
export async function getTimestampNotes(videoId: string) {
  const result = await sql`
    SELECT notes
    FROM timestamp_notes
    WHERE video_id = ${videoId}
  `;
  
  return result.rows[0]?.notes
}


export interface TimestampNote {
  id: string;
  timestamp: number; 
  title?: string;
  content: string;
  created_at: string;
  updated_at?: string;
}


// Save all timestamped notes for a video
export async function saveTimestampNotes(videoId: string, notes: TimestampNote[]) {
  return await sql`
    INSERT INTO timestamp_notes (video_id, notes, last_updated)
    VALUES (${videoId}, ${JSON.stringify(notes)}, CURRENT_TIMESTAMP)
    ON CONFLICT (video_id) 
    DO UPDATE SET 
      notes = ${JSON.stringify(notes)},
      last_updated = CURRENT_TIMESTAMP
    RETURNING notes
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
    collectionId: string,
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
            AND v.collection_id = ${collectionId}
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
          AND v.collection_id = ${collectionId}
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


export async function getQuizByVideo(userId: string, collectionId: string, videoId: string) {
  return await sql`
    SELECT q.*
    FROM quiz q
    JOIN videos v ON v.id = q.video_id
    WHERE v.id = ${videoId}
      AND v.user_id = ${userId}
      AND v.collection_id = ${collectionId}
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
export async function getNotesByVideo(userId: string, collectionId: string, videoId: string) {
  return await sql`
      SELECT n.text
      FROM notes n
      JOIN videos v ON n.video_id = v.id
      WHERE v.id = ${videoId}
          AND v.user_id = ${userId}
          AND v.collection_id = ${collectionId}
  `;
}

export async function saveNotes(videoId: string, text: string) {
  return await sql`
      INSERT INTO notes (video_id, text)
      VALUES (${videoId}, ${text})
      RETURNING text
  `;
}

export async function updateNotes(videoId: string, text: string) {
  return await sql`
    UPDATE notes
    SET text = ${text}
    WHERE video_id = ${videoId}
    RETURNING text
  `;
}

// Summary queries
export async function getSummaryByVideo(userId: string, collectionId: string, videoId: string) {
  return await sql`
      SELECT s.text
      FROM summary s
      JOIN videos v ON s.video_id = v.id
      WHERE v.id = ${videoId}
          AND v.user_id = ${userId}
          AND v.collection_id = ${collectionId}
  `;
}

export async function saveSummary(videoId: string, text: string) {
  return await sql`
      INSERT INTO summary (video_id, text)
      VALUES (${videoId}, ${text})
      RETURNING text
  `;
}

export async function updateSummary(videoId: string, text: string) {
  return await sql`
    UPDATE summary
    SET text = ${text}
    WHERE video_id = ${videoId}
    RETURNING text
  `;
}