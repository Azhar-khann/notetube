/**
 * What the read-only demo shows: the 15 eval videos, organised the way a user would
 * in the app (categories → collections → videos), plus what a user would have typed
 * or done: goals, notes, a few resources added to the roadmap, and a week of progress.
 * The generated content comes from the eval cache and demo/generate.ts (see build.ts);
 * this file holds only the hand-written parts.
 */
import type { Subject } from '../shared/services/determineSubject';

/** Every demo row belongs to this user, which is how the seed recognises its own data. */
export const DEMO_USER_ID = '00000000-0000-4000-8000-00000000de30';
export const DEMO_USER = { firstName: 'Demo', lastName: 'user' };

/** Every generated part of the demo (videos, roadmap, recommendations) comes from this model. */
export const DEMO_MODEL = 'gpt-6.1-terra';

export interface DemoCollection {
  title: string;
  description: string;
  subject: Subject;
  videoIds: string[]; // YouTube ids, in the order they appear in the collection
}

export interface DemoCategory {
  name: string;
  description: string;
  color: string; // one of the swatches in the web app's category colour picker
  collections: DemoCollection[];
}

export const DEMO_CATEGORIES: DemoCategory[] = [
  {
    name: 'Mathematics',
    description:
      'The ideas underneath everything else: what infinity really means, and the geometry of vectors and linear equations that machine learning is built on.',
    color: '#10B981',
    collections: [
      {
        title: 'Infinity',
        description: "Hilbert's hotel, and why a full infinite hotel can always make room.",
        subject: 'Mathematics',
        videoIds: ['Uj3_KqkI9Zo'], // The Infinite Hotel Paradox
      },
      {
        title: 'Linear Algebra',
        description: 'Vectors and the geometry of linear equations, from 3Blue1Brown and MIT 18.06.',
        subject: 'Mathematics',
        videoIds: ['fNk_zzaMoSs', 'J7DzL2_Na80'], // Vectors, Chapter 1; MIT 18.06 Lecture 1
      },
    ],
  },
  {
    name: 'AI & Machine Learning',
    description:
      'How models learn from data, from the gradient descent behind training to what large language models are and how to build one from scratch.',
    color: '#60A5FA',
    collections: [
      {
        title: 'How Models Learn',
        description: 'Gradient descent, the optimisation behind most of machine learning.',
        subject: 'Computer Science',
        videoIds: ['sDv4f4s2SB8'], // Gradient Descent, Step-by-Step
      },
      {
        title: 'Large Language Models',
        description: 'What LLMs are, how they are trained, and how assistants like ChatGPT are built on them.',
        subject: 'Computer Science',
        videoIds: ['zjkBMFhNj_g', '7xTGNNLPyMI'], // Intro to Large Language Models; Deep Dive into LLMs like ChatGPT
      },
      {
        title: 'Build It From Scratch',
        description: 'Writing a GPT in code, one step at a time.',
        subject: 'Computer Science',
        videoIds: ['kCc8FmEb1nY'], // Let's build GPT
      },
    ],
  },
  {
    name: 'Programming',
    description:
      'Languages, databases and algorithms: quick tours to get a feel for a tool, and full-length courses and lectures for when you want the fundamentals properly.',
    color: '#8B5CF6',
    collections: [
      {
        title: 'Quick Tours',
        description: 'A programming language in a couple of minutes.',
        subject: 'Computer Science',
        videoIds: ['5C_HPTJg5ek'], // Rust in 100 Seconds
      },
      {
        title: 'Full Courses and Lectures',
        description: "A full beginner's course in SQL, and MIT's first lecture on algorithms.",
        subject: 'Computer Science',
        videoIds: ['HXV3zeQKqGY', 'HtSuA80QTyo'], // SQL Tutorial; MIT 6.006 Lecture 1
      },
    ],
  },
  {
    name: 'Business & Personal Growth',
    description:
      'How startups find ideas worth building, how the economy around them works, and the habits that decide whether any of it gets done.',
    color: '#EAB308',
    collections: [
      {
        title: 'Startups and the Economy',
        description: 'Finding startup ideas worth pursuing, and how the economic machine works.',
        subject: 'Social Science',
        videoIds: ['Th8JoIan4dg', 'PHe0bXAIuk0'], // How to Get and Evaluate Startup Ideas; How The Economic Machine Works
      },
      {
        title: 'Productivity',
        description: 'Why we procrastinate, and what it costs us.',
        subject: 'Social Science',
        videoIds: ['arj7oStGLkU'], // Inside the Mind of a Master Procrastinator
      },
    ],
  },
  {
    name: 'Science & History',
    description:
      'How the body fights off an infection, and how the switch from foraging to farming reshaped human society: science and history told as stories.',
    color: '#F43F5E',
    collections: [
      {
        title: 'Biology and Early History',
        description: 'The immune system against a bacterial infection, and the agricultural revolution.',
        subject: 'Science',
        videoIds: ['zQGOcOUBi6s', 'Yocja_N5s1I'], // The Immune System Explained I; The Agricultural Revolution
      },
    ],
  },
];

export const DEMO_VIDEO_IDS = DEMO_CATEGORIES.flatMap((c) => c.collections.flatMap((col) => col.videoIds));

/**
 * Reading links that are broken in a way the eval link check records only as "fetch failed".
 * (404s and DNS errors are dropped automatically, see build.ts.)
 */
export const KNOWN_BROKEN_LINKS: Record<string, string> = {
  'https://klein.mit.edu/~gs/dela/dela_4-1.pdf': 'TLS certificate fails verification (checked 2026-11-30)',
};

/** The learning goal the demo roadmap was generated from (demo/generate.ts). */
export const DEMO_ROADMAP_GOAL = 'Understand how large language models work, from the math up';

/**
 * Roadmap links that resolve on YouTube, but to something other than what the model named.
 * (Links that don't resolve at all are dropped automatically, see build.ts.)
 */
export const MISLABELLED_ROADMAP_LINKS: Record<string, string> = {
  'https://www.youtube.com/playlist?list=PLZHQObOWTQDMsr9K-rj53DwVRMYO3t5Yr':
    'named "Essence of Linear Algebra" but is 3Blue1Brown\'s "Essence of calculus" playlist (checked 2026-11-30)',
};

/**
 * Resources the demo user added to the roadmap's first topic, "Linear Algebra for Neural
 * Networks", whose only generated resource was the mislabelled link above. Both links were
 * checked with YouTube oEmbed on 2026-11-30.
 */
export const DEMO_ROADMAP_ADDITIONS = {
  topic: 0,
  resources: [
    {
      name: 'Vectors | Chapter 1, Essence of linear algebra',
      overview: 'Vectors as arrows, as lists of numbers, and the two operations everything else builds on.',
      link: 'https://www.youtube.com/watch?v=fNk_zzaMoSs',
      rating: 5,
      totalduration: '≈ 10 min',
      channel: '3Blue1Brown',
      type: 'video' as const,
    },
    {
      name: 'Linear transformations and matrices | Chapter 3, Essence of linear algebra',
      overview: 'Matrices as functions that move space, the picture behind every layer of a neural network.',
      link: 'https://www.youtube.com/watch?v=kYB8IZa5AuE',
      rating: 5,
      totalduration: '≈ 11 min',
      channel: '3Blue1Brown',
      type: 'video' as const,
    },
  ],
};

/**
 * Goals, written by hand as a user would type them, each in its category's colour.
 * Dates are relative to when the seed runs.
 */
export const DEMO_GOALS = [
  {
    title: 'Understand how LLMs work',
    description: 'Build up from vectors and gradient descent to how ChatGPT-style models are trained.',
    color: '#3B82F6',
    createdDaysAgo: 6,
    dueInDays: 21,
    videoIds: ['fNk_zzaMoSs', 'sDv4f4s2SB8', 'zjkBMFhNj_g', '7xTGNNLPyMI', 'kCc8FmEb1nY'],
  },
  {
    title: 'Finish the linear algebra basics',
    description: "Get the geometric picture of vectors, then MIT's first lecture on linear equations.",
    color: '#10B981',
    createdDaysAgo: 6,
    dueInDays: 10,
    videoIds: ['fNk_zzaMoSs', 'J7DzL2_Na80'], // Vectors done, MIT 18.06 half watched
  },
  {
    title: 'Sharpen my programming fundamentals',
    description: "A quick look at Rust, MIT's first algorithms lecture, and enough SQL for my side project.",
    color: '#8B5CF6',
    createdDaysAgo: 5,
    dueInDays: 3, // exactly 3 days: the app's deadline reminder fires for it
    videoIds: ['5C_HPTJg5ek', 'HtSuA80QTyo', 'HXV3zeQKqGY'],
  },
  {
    title: 'Get through the short explainers',
    description: "Clear the quick ones before the long lectures: Hilbert's hotel, Rust and the immune system.",
    color: '#14B8A6',
    createdDaysAgo: 6,
    dueInDays: 7,
    videoIds: ['Uj3_KqkI9Zo', '5C_HPTJg5ek', 'zQGOcOUBi6s'], // all completed: the achieved goal
  },
  {
    title: 'Think like a founder',
    description: 'How to find startup ideas worth pursuing, and how the economy around them works.',
    color: '#F97316',
    createdDaysAgo: 4,
    dueInDays: 14,
    videoIds: ['Th8JoIan4dg', 'PHe0bXAIuk0', 'arj7oStGLkU'],
  },
];

/**
 * A week of progress, relative to when the seed runs: some videos finished, the rest watched
 * part of the way. Every day of the last six has a completion (1 to 2 a day), so the streak is
 * unbroken, and today always has one, so this week's chart is never empty.
 */
export const DEMO_PROGRESS = {
  completed: [
    { videoId: 'Uj3_KqkI9Zo', daysAgo: 5 }, // The Infinite Hotel Paradox
    { videoId: '5C_HPTJg5ek', daysAgo: 4 }, // Rust in 100 Seconds
    { videoId: 'fNk_zzaMoSs', daysAgo: 4 }, // Vectors, Chapter 1
    { videoId: 'zQGOcOUBi6s', daysAgo: 3 }, // The Immune System Explained I
    { videoId: 'arj7oStGLkU', daysAgo: 2 }, // Inside the Mind of a Master Procrastinator
    { videoId: 'sDv4f4s2SB8', daysAgo: 1 }, // Gradient Descent, Step-by-Step
    { videoId: 'Th8JoIan4dg', daysAgo: 0 }, // How to Get and Evaluate Startup Ideas
  ],
  // Watched more recently than the finished video in their collection, so the library cards
  // (which show each collection's last-watched video) mix finished and half-watched videos.
  partlyWatched: [
    { videoId: 'zjkBMFhNj_g', fraction: 0.4, daysAgo: 0 }, // Intro to Large Language Models: the latest, so "Continue learning"
    { videoId: 'HtSuA80QTyo', fraction: 0.6, daysAgo: 1 }, // MIT 6.006 Lecture 1
    { videoId: 'HXV3zeQKqGY', fraction: 0.25, daysAgo: 0 }, // SQL Tutorial
    { videoId: 'PHe0bXAIuk0', fraction: 0.5, daysAgo: 0 }, // How The Economic Machine Works
    { videoId: 'kCc8FmEb1nY', fraction: 0.3, daysAgo: 2 }, // Let's build GPT
    { videoId: 'Yocja_N5s1I', fraction: 0.5, daysAgo: 1 }, // The Agricultural Revolution
    { videoId: 'J7DzL2_Na80', fraction: 0.5, daysAgo: 3 }, // MIT 18.06 Lecture 1: the Linear Algebra card's video
    { videoId: '7xTGNNLPyMI', fraction: 0.15, daysAgo: 4 }, // Deep Dive into LLMs like ChatGPT
  ],
  /** Roadmap resources marked done, as [topic index, how many of its first resources]. */
  roadmapResourcesDone: [
    [0, 2], // Linear Algebra for Neural Networks: both added videos
    [1, 1], // Calculus and Optimization: its one resource
    [2, 1], // Probability and Information: one of two
  ] as Array<[number, number]>,
};

/**
 * Quizzes the demo user has taken, on videos they finished, as the share of questions they
 * got right. The seed answers that many correctly, spread through the quiz; visitors can
 * still retake them in the demo (graded, not saved).
 */
export const DEMO_QUIZ_RESULTS = [
  { videoId: '5C_HPTJg5ek', score: 1 }, // Rust in 100 Seconds: 10 of 10
  { videoId: 'fNk_zzaMoSs', score: 0.83 }, // Vectors, Chapter 1: 5 of 6
  { videoId: 'sDv4f4s2SB8', score: 0.77 }, // Gradient Descent: 10 of 13
  { videoId: 'Th8JoIan4dg', score: 0.63 }, // How to Get and Evaluate Startup Ideas: 12 of 19
];

/**
 * Notes the demo user wrote on three videos they watched, in their own words, from the
 * videos' breakdowns. `blocks` become the rich-text note (TipTap JSON and HTML, see
 * build.ts); `timestamps` are [seconds, note] timestamp notes on the lesson page.
 */
export type NoteBlock = ['h2', string] | ['p', string] | ['ul' | 'ol', string[]];

export const DEMO_NOTES: { videoId: string; blocks: NoteBlock[]; timestamps: Array<[number, string]> }[] = [
  {
    videoId: 'fNk_zzaMoSs', // Vectors, Chapter 1
    blocks: [
      ['h2', 'Three ways to see a vector'],
      ['ul', [
        'Physics: an arrow with a length and a direction. Where it sits does not matter.',
        'Computer science: an ordered list of numbers, like [square footage, price] for a house.',
        'Math: anything you can add together and multiply by a number.',
      ]],
      ['h2', 'Coordinates'],
      ['p', 'Root every arrow at the origin. Its coordinates are instructions: how far to walk along x, then along y (and along z in 3D).'],
      ['h2', 'The two operations'],
      ['ul', [
        'Addition: put the tail of the second arrow on the tip of the first. With numbers, add the matching entries.',
        'Scaling: multiply every entry by the number. A negative number also flips the direction.',
      ]],
      ['p', 'The point of linear algebra: switch between the arrow picture and the list of numbers, whichever makes the problem easier.'],
    ],
    timestamps: [
      [118, 'Coordinates are directions from the origin: walk along x first, then y.'],
      [276, 'Vector sum = tip to tail. With numbers, add the matching entries.'],
      [414, 'Scaling by a negative number turns the arrow around.'],
    ],
  },
  {
    videoId: 'sDv4f4s2SB8', // Gradient Descent, Step-by-Step
    blocks: [
      ['h2', 'The idea'],
      ['p', 'Instead of solving for where the derivative is zero, start from a guess and keep stepping downhill on the loss curve. Steps are big far from the minimum and small close to it.'],
      ['h2', 'One step'],
      ['ol', [
        'Take the derivative of the loss (here the sum of squared residuals) for each parameter.',
        'Plug in the current values to get the slope.',
        'Step size = slope × learning rate.',
        'New value = old value − step size.',
      ]],
      ['h2', 'When to stop'],
      ['ul', ['When the step size gets tiny (e.g. below 0.001).', 'Or after a maximum number of steps.']],
      ['p', 'With two parameters (intercept and slope) the derivatives together are the gradient. Stochastic gradient descent uses a random sample of the data at each step, which makes it fast on big datasets.'],
    ],
    timestamps: [
      [128, 'The sum of squared residuals is the loss function in this example.'],
      [581, 'Learning rate 0.1: a derivative of −5.7 gives a step of −0.57, so the intercept goes from 0 to 0.57.'],
      [1315, 'Stochastic GD: the same steps, on a random sample of the data each time.'],
    ],
  },
  {
    videoId: 'zjkBMFhNj_g', // Intro to Large Language Models (40% watched)
    blocks: [
      ['h2', 'An LLM is two files'],
      ['p', 'A parameters file (Llama 2 70B has 70 billion of them) and a small program that runs the network on them.'],
      ['h2', 'Training'],
      ['ul', [
        'Pre-training: compress a huge amount of internet text into the parameters by predicting the next word. Expensive, done rarely.',
        'Fine-tuning: the same objective, but on high-quality conversations written by people. This turns a document generator into an assistant.',
        'Optional: people compare two answers instead of writing one (RLHF).',
      ]],
      ['h2', 'To look into'],
      ['ul', ['How scaling laws predict performance from model size and data.', 'Why individual parameters are so hard to interpret.']],
    ],
    timestamps: [
      [234, 'Training is like lossy compression of the internet: thousands of GPUs for days.'],
      [856, 'Base model vs assistant: fine-tuning changes the data, not the objective.'],
      [1267, 'RLHF: comparing two answers is easier than writing a perfect one.'],
    ],
  },
];

/**
 * Timestamp notes the demo user left on seven more videos while watching, in their own words,
 * from the videos' breakdowns (chapter titles and summaries), never the transcripts. Each sits
 * inside the chapter it's about, within the part of the video they've watched (the seed checks).
 */
export const DEMO_TIMESTAMP_NOTES: { videoId: string; timestamps: Array<[number, string]> }[] = [
  {
    videoId: 'Uj3_KqkI9Zo', // The Infinite Hotel Paradox
    timestamps: [
      [40, 'One new guest: everyone moves from room n to room n+1, which frees room 1.'],
      [95, 'An infinite bus: guests move from n to 2n, so every odd room opens up.'],
      [180, 'Infinitely many buses: old guests get powers of 2, the first bus powers of 3, the next powers of 5. There are always more primes.'],
      [275, 'It only works because the rooms are countable (aleph-zero). The real numbers are a bigger, uncountable infinity.'],
    ],
  },
  {
    videoId: 'zQGOcOUBi6s', // The Immune System Explained I
    timestamps: [
      [120, 'After the cut: macrophages eat the bacteria and cause the swelling, then neutrophils arrive from the blood.'],
      [190, 'Dendritic cells carry pieces of the bacteria to a lymph node to find a matching helper T cell.'],
      [300, 'Antibodies tag the bacteria so macrophages can eat them. Memory cells stay behind for next time.'],
    ],
  },
  {
    videoId: 'arj7oStGLkU', // Inside the Mind of a Master Procrastinator
    timestamps: [
      [190, 'Rational Decision-Maker vs the Instant Gratification Monkey: the Monkey takes the wheel when the work is hard.'],
      [450, 'The Panic Monster only wakes up when a deadline or public embarrassment gets close.'],
      [620, 'The real problem is things with no deadline (health, relationships, side projects): panic never shows up.'],
      [740, 'Life Calendar: one box per week of a 90-year life. Count how many are gone.'],
    ],
  },
  {
    videoId: 'Th8JoIan4dg', // How to Get and Evaluate Startup Ideas
    timestamps: [
      [60, 'Most common mistake: a solution in search of a problem. Start from the problem.'],
      [200, 'Tar pit ideas look easy and everyone has the problem, but something keeps breaking them. Talk to people who tried.'],
      [900, 'Schlep blindness: Stripe. Payments were painful, but nobody wanted to deal with the banks.'],
      [1215, 'At least 70% of the top YC companies found their idea organically. Become an expert or build things first.'],
    ],
  },
  {
    videoId: 'HtSuA80QTyo', // MIT 6.006 Lecture 1 (60% watched)
    timestamps: [
      [935, 'Peak: an element at least as big as its neighbors (an end only needs to beat one).'],
      [1330, 'Scanning from the left is Θ(n) in the worst case, e.g. an increasing array.'],
      [1690, 'Divide and conquer: check the middle, go toward the bigger neighbor. If neither is bigger, the middle is a peak.'],
    ],
  },
  {
    videoId: 'PHe0bXAIuk0', // How The Economic Machine Works (50% watched)
    timestamps: [
      [220, 'Credit is a promise to pay back. The debt is an asset for the lender and a liability for the borrower.'],
      [610, 'Borrowing for a tractor (more output) is good credit; borrowing for things you can\'t pay back isn\'t.'],
      [725, 'Short-term cycle: spending outruns production, prices rise, rates go up, recession, rates come down again.'],
    ],
  },
  {
    videoId: 'kCc8FmEb1nY', // Let's build GPT (30% watched)
    timestamps: [
      [480, 'Character-level tokenizer: only 65 tokens, but long sequences. GPT-2 uses byte-pair encoding instead.'],
      [880, 'Train on random fixed-length chunks. Targets are the inputs shifted by one, so every position is its own example.'],
      [1340, 'Bigram baseline: each character just looks up the next one\'s logits. Starting loss should be about ln(65) ≈ 4.17.'],
    ],
  },
];
