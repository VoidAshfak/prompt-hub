// Demo content for `npm run seed:demo`. Fictional people, example.com emails.

export const DEMO_USERS = [
    { key: "maya", name: "Maya Chen", focus: ["product", "ux", "writing"] },
    { key: "daniel", name: "Daniel Okafor", focus: ["coding", "javascript", "debugging"] },
    { key: "sofia", name: "Sofia Martinez", focus: ["marketing", "copywriting", "email"] },
    { key: "arjun", name: "Arjun Patel", focus: ["data", "sql", "analytics"] },
    { key: "emma", name: "Emma Lindqvist", focus: ["writing", "editing"] },
    { key: "kenji", name: "Kenji Watanabe", focus: ["imagegen", "design"] },
    { key: "priya", name: "Priya Raman", focus: ["career", "job", "interview"] },
    { key: "lucas", name: "Lucas Moreau", focus: ["learning", "teaching"] },
    { key: "hannah", name: "Hannah Becker", focus: ["productivity", "planning"] },
    { key: "omar", name: "Omar Haddad", focus: ["startup", "business"] },
    { key: "grace", name: "Grace Kim", focus: ["cooking", "mealprep"] },
    { key: "tomas", name: "Tomas Silva", focus: ["travel"] },
    { key: "aisha", name: "Aisha Bello", focus: ["socialmedia", "marketing"] },
    { key: "noah", name: "Noah Thompson", focus: ["finance", "budgeting"] },
    { key: "chloe", name: "Chloe Dubois", focus: ["language", "learning"] },
    { key: "ravi", name: "Ravi Shankar", focus: ["devops", "coding"] },
    { key: "zoe", name: "Zoe Adams", focus: ["fiction", "storytelling"] },
    { key: "mateo", name: "Mateo Rossi", focus: ["sales", "support"] },
];

// Hand-written prompts. `q` = how good/popular it is (1-5), drives the star distribution.
export const DEMO_PROMPTS = [
    // Maya: product / UX
    { by: "maya", q: 5, tag: "#product, #ux", prompt: "Act as a senior product designer reviewing my onboarding flow. I'll paste each screen's copy and describe the layout. For every screen, list (1) what the user is trying to do, (2) the biggest point of friction, and (3) one concrete change, ordered by impact. Finish with the single change you'd ship first and why." },
    { by: "maya", q: 4, tag: "#product, #research", prompt: "Write 8 open-ended user interview questions to understand why people cancel a subscription for [product]. Avoid leading questions, start broad and get more specific, and add one follow-up probe under each question." },
    { by: "maya", q: 3, tag: "#product, #writing", prompt: "Turn these rough meeting notes into a one-page product brief with the sections: Problem, Who it affects, Evidence, Proposed solution, Out of scope, Open questions. Keep each section under 80 words.\n\nNotes: [paste notes]" },
    { by: "maya", q: 4, tag: "#ux, #accessibility", prompt: "Review this UI copy for accessibility and plain language. Flag jargon, vague button labels and anything that relies on color alone. Return a table with columns: Original, Problem, Suggested rewrite.\n\n[paste copy]" },
    { by: "maya", q: 2, tag: "#product", prompt: "Give me 5 ways to measure whether our new search feature is working, with the metric, how to collect it, and what a good result looks like after 30 days." },

    // Daniel: coding
    { by: "daniel", q: 5, tag: "#coding, #debugging", prompt: "You are a patient senior engineer. I'll paste an error message and the code around it. First explain in plain English what the error means, then list the 3 most likely causes in order of probability, then show the smallest code change that fixes the most likely one. Don't rewrite unrelated code." },
    { by: "daniel", q: 5, tag: "#coding, #codereview", prompt: "Review this pull request like a thoughtful teammate. Group comments into: bugs, edge cases, readability, and nitpicks. For each bug, show the failing input. Be direct but kind, and skip praise unless something is genuinely clever.\n\n[paste diff]" },
    { by: "daniel", q: 4, tag: "#javascript, #coding", prompt: "Explain the difference between `map`, `forEach`, `filter` and `reduce` in JavaScript to someone coming from Python. Use one small example dataset for all four and show the Python equivalent next to each." },
    { by: "daniel", q: 3, tag: "#coding, #testing", prompt: "Write unit tests for the function below using [Jest / Vitest]. Cover the happy path, empty input, invalid types and one boundary case. Use descriptive test names that read like sentences.\n\n[paste function]" },
    { by: "daniel", q: 4, tag: "#coding, #regex", prompt: "Write a regular expression that matches [describe pattern]. Then break it down piece by piece, give 5 strings it should match and 5 it should not, and point out any edge case it still gets wrong." },

    // Sofia: marketing / copy
    { by: "sofia", q: 5, tag: "#marketing, #copywriting", prompt: "Write 10 headline options for a landing page selling [product] to [audience]. Use 5 different angles (pain, outcome, curiosity, social proof, contrarian), two headlines per angle, each under 10 words. Mark the two you'd A/B test first." },
    { by: "sofia", q: 4, tag: "#email, #marketing", prompt: "Write a 3-email welcome sequence for new subscribers of [brand]. Email 1: deliver the freebie and set expectations. Email 2: tell the founder story in under 150 words. Email 3: soft pitch with one clear CTA. Include subject lines and preview text." },
    { by: "sofia", q: 3, tag: "#copywriting", prompt: "Rewrite this product description so it focuses on benefits instead of features. Keep it under 120 words, use second person, and end with a line that handles the most common objection.\n\n[paste description]" },
    { by: "sofia", q: 4, tag: "#marketing, #seo", prompt: "Act as an SEO strategist. For the keyword \"[keyword]\", suggest a blog post outline that matches search intent: H1, 5-7 H2s, the questions each section should answer, and a meta description under 155 characters." },

    // Arjun: data
    { by: "arjun", q: 5, tag: "#sql, #data", prompt: "I'll describe my tables and what I want to know. Write the SQL query (PostgreSQL), explain each clause in one line, and suggest an index if the query would be slow on 10M rows.\n\nTables: [describe]\nQuestion: [what you want]" },
    { by: "arjun", q: 4, tag: "#data, #analytics", prompt: "Here is a CSV sample of our sales data. Suggest 5 questions worth answering with it, the chart type for each, and the pandas code to produce the first chart.\n\n[paste first 20 rows]" },
    { by: "arjun", q: 3, tag: "#excel, #data", prompt: "Write an Excel formula that [describe goal]. Explain how it works, then give a version for Google Sheets if it differs." },
    { by: "arjun", q: 4, tag: "#analytics, #writing", prompt: "Turn these dashboard numbers into a 5-sentence update for leadership. Lead with what changed and why it matters, mention one risk, and avoid jargon.\n\n[paste numbers]" },

    // Emma: writing
    { by: "emma", q: 5, tag: "#writing, #editing", prompt: "Edit my draft like a professional editor. Keep my voice. Cut filler, fix rhythm, and flag any claim that needs a source. Return the edited text first, then a short list of the 5 most important changes you made and why." },
    { by: "emma", q: 4, tag: "#writing", prompt: "I'm stuck on the opening of my essay about [topic]. Give me 5 different first paragraphs: a story, a surprising fact, a question, a bold claim, and a quiet observation. Each under 70 words." },
    { by: "emma", q: 3, tag: "#writing, #summary", prompt: "Summarize this article in three layers: one sentence, one paragraph, and five bullet points with the key evidence. Note anything the author claims without support.\n\n[paste article]" },
    { by: "emma", q: 3, tag: "#editing", prompt: "Check this text for passive voice, sentences over 30 words and repeated words within the same paragraph. Show each issue with a suggested fix.\n\n[paste text]" },

    // Kenji: image generation
    { by: "kenji", q: 5, tag: "#imagegen, #midjourney", prompt: "Cozy Japanese kissaten at golden hour, rain on the window, steam rising from a pour-over coffee, warm tungsten light, 35mm film photography, shallow depth of field, Kodak Portra 400 tones --ar 3:2 --style raw" },
    { by: "kenji", q: 4, tag: "#imagegen, #design", prompt: "Flat vector illustration of a small team building a rocket out of cardboard boxes, playful, pastel palette (peach, mint, lavender), thick outlines, lots of negative space, for a startup landing page hero" },
    { by: "kenji", q: 4, tag: "#imagegen, #product", prompt: "Studio product photo of [product] on a seamless terracotta background, soft box light from the left, subtle shadow, minimal props, high detail, e-commerce hero shot, 4:5" },
    { by: "kenji", q: 3, tag: "#design, #branding", prompt: "Suggest 3 color palettes for a brand that feels [adjectives]. For each: 5 hex codes, which to use for background, text, primary button and accent, and a one-line mood description." },
    { by: "kenji", q: 3, tag: "#imagegen", prompt: "Isometric 3D render of a tiny floating island library, waterfalls spilling off the edges, warm lanterns, clouds below, soft global illumination, Blender style, 1:1" },

    // Priya: career
    { by: "priya", q: 5, tag: "#career, #resume", prompt: "Rewrite these resume bullet points using the format: action verb + what you did + measurable result. If a result is missing, ask me for it instead of inventing numbers. Keep each bullet to one line.\n\n[paste bullets]" },
    { by: "priya", q: 5, tag: "#interview, #job", prompt: "Act as an interviewer for a [role] position at [company type]. Ask me one behavioral question at a time, wait for my answer, then score it on the STAR method (1-5 for each part) and suggest how to make it stronger. Start when I say ready." },
    { by: "priya", q: 4, tag: "#career, #linkedin", prompt: "Write a LinkedIn About section for me in first person, under 200 words. Open with what I help people do, include two concrete achievements, and end with what I'm looking for next. Details: [paste background]" },
    { by: "priya", q: 4, tag: "#job, #email", prompt: "Write a short, polite follow-up email to send 5 days after a job interview for [role]. Reference one specific topic we discussed: [topic]. No more than 120 words." },
    { by: "priya", q: 3, tag: "#career, #negotiation", prompt: "Help me prepare for a salary negotiation. My offer is [amount] for [role] in [city]. Give me a target number with reasoning, three phrases to open the conversation, and responses to the two most likely pushbacks." },

    // Lucas: learning / teaching
    { by: "lucas", q: 5, tag: "#learning, #teaching", prompt: "Explain [concept] to me using the Feynman technique: start with a simple explanation a 12-year-old would get, then point out where that simplification breaks, then give the more precise version. End with 3 questions to check my understanding." },
    { by: "lucas", q: 4, tag: "#teaching, #quiz", prompt: "Create a 10-question quiz on [topic] for [grade level]. Mix multiple choice, true/false and short answer. Add an answer key with a one-sentence explanation for each answer." },
    { by: "lucas", q: 4, tag: "#learning, #studytips", prompt: "Make me a 4-week study plan to learn [skill] with 45 minutes a day. Each week needs a goal, daily tasks, one free resource, and a small project to prove I learned it." },
    { by: "lucas", q: 3, tag: "#teaching", prompt: "Write a lesson plan for a 50-minute class on [topic]: hook (5 min), direct instruction (15), guided practice (15), independent practice (10), exit ticket (5). Include materials needed." },

    // Hannah: productivity
    { by: "hannah", q: 5, tag: "#productivity, #planning", prompt: "Here is my brain dump for the week. Sort it into: must do this week, schedule later, delegate, and drop. For the must-do items, estimate time, and build a realistic plan around my fixed commitments: [list them].\n\n[paste brain dump]" },
    { by: "hannah", q: 4, tag: "#productivity, #email", prompt: "Draft a polite reply that declines this meeting request but offers an async alternative. Keep it under 80 words and friendly.\n\n[paste request]" },
    { by: "hannah", q: 3, tag: "#productivity", prompt: "Act as my accountability coach. Ask me what I planned to finish today, what actually happened, and what got in the way. Then suggest one small change for tomorrow. Keep it short and encouraging." },
    { by: "hannah", q: 3, tag: "#planning, #meetings", prompt: "Turn this meeting transcript into: decisions made, action items (owner + due date), and open questions. Ignore small talk.\n\n[paste transcript]" },

    // Omar: startup / business
    { by: "omar", q: 5, tag: "#startup, #business", prompt: "Be a skeptical investor. I'll describe my startup idea. Ask me the 7 hardest questions you'd ask in a first meeting, one at a time. After all answers, tell me the biggest risk you still see and what evidence would change your mind." },
    { by: "omar", q: 4, tag: "#startup, #pitch", prompt: "Write a 60-second elevator pitch for [startup] aimed at [audience]. Structure: problem, who has it, our solution, proof it works, the ask. Plain language, no buzzwords." },
    { by: "omar", q: 3, tag: "#business, #strategy", prompt: "Do a SWOT analysis for [business] entering [market]. Be specific: every point should mention a competitor, a number, or a customer behavior. End with the one strategic move you'd prioritize." },
    { by: "omar", q: 3, tag: "#startup", prompt: "List 15 places where [target customer] already spends time online and offline, and for each, one low-cost way to reach them in the next 2 weeks." },

    // Grace: cooking
    { by: "grace", q: 5, tag: "#cooking, #mealprep", prompt: "Plan 5 weekday dinners for 2 people using one grocery list under [budget]. Reuse ingredients across meals, keep each under 30 minutes, and include a prep-ahead step I can do on Sunday." },
    { by: "grace", q: 4, tag: "#cooking", prompt: "I have these ingredients: [list]. Suggest 3 dinners I can make without shopping, with steps and cooking time. Mark which one is fastest." },
    { by: "grace", q: 3, tag: "#cooking, #baking", prompt: "Convert this recipe from cups to grams and from Fahrenheit to Celsius. Keep the steps the same and flag any ingredient where volume to weight is unreliable.\n\n[paste recipe]" },
    { by: "grace", q: 3, tag: "#mealprep, #health", prompt: "Make a high-protein vegetarian lunch plan for 5 days with roughly 30 g protein per meal. Include a shopping list grouped by store section." },

    // Tomas: travel
    { by: "tomas", q: 5, tag: "#travel, #planning", prompt: "Plan a 4-day trip to [city] for someone who loves food and walking and hates crowds. For each day: a morning, afternoon and evening plan grouped by neighborhood, one local dish to try, and one thing tourists usually miss." },
    { by: "tomas", q: 4, tag: "#travel", prompt: "Create a packing list for [number] days in [destination] during [month]. Carry-on only. Group by clothes, toiletries, tech and documents, and note what I can buy there instead of packing." },
    { by: "tomas", q: 3, tag: "#travel, #language", prompt: "Teach me 15 essential phrases in [language] for a trip: greetings, ordering food, directions, and emergencies. Include pronunciation written the way an English speaker would say it." },

    // Aisha: social media
    { by: "aisha", q: 5, tag: "#socialmedia, #marketing", prompt: "Create a 2-week content calendar for [brand] on Instagram. Mix educational, behind-the-scenes and promotional posts (60/30/10). For each post: hook, caption under 100 words, format (reel, carousel, story) and best day to post." },
    { by: "aisha", q: 4, tag: "#socialmedia, #copywriting", prompt: "Write 10 scroll-stopping hooks for short videos about [topic]. Each under 12 words. Use curiosity, a bold claim, or a relatable mistake." },
    { by: "aisha", q: 3, tag: "#socialmedia", prompt: "Turn this blog post into a LinkedIn carousel: 8 slides, one idea per slide, max 25 words each, with a strong first slide and a CTA on the last.\n\n[paste post]" },
    { by: "aisha", q: 3, tag: "#socialmedia, #community", prompt: "Write friendly replies to these 5 comments on our post. One is a complaint, so acknowledge it and move it to DMs without sounding scripted.\n\n[paste comments]" },

    // Noah: finance
    { by: "noah", q: 5, tag: "#finance, #budgeting", prompt: "Help me build a monthly budget. My take-home pay is [amount]. Here are my fixed costs: [list]. Suggest a split for needs, wants and savings, flag anything unusually high, and give me 3 small changes that would save at least [amount] a month." },
    { by: "noah", q: 4, tag: "#finance", prompt: "Explain compound interest with a simple example: [amount] invested monthly for 10, 20 and 30 years at 5% and 7%. Show the totals in a table and explain why starting early matters more than the rate." },
    { by: "noah", q: 3, tag: "#finance, #learning", prompt: "Explain the difference between an index fund, an ETF and a mutual fund in plain English, with one pro and one con each. No investment advice, just how they work." },

    // Chloe: languages
    { by: "chloe", q: 5, tag: "#language, #learning", prompt: "Be my [language] conversation partner. Talk to me about everyday topics at an [A2/B1] level. Keep your messages short. When I make a mistake, finish your reply normally, then add a short correction section at the end." },
    { by: "chloe", q: 4, tag: "#language", prompt: "Give me 20 high-frequency [language] verbs with their present-tense conjugation for I/you/we and one example sentence each, sorted from most to least common." },
    { by: "chloe", q: 3, tag: "#language, #writing", prompt: "Correct my [language] paragraph. Show the corrected version, then explain each correction in English in one line, grouped by grammar, vocabulary and word order.\n\n[paste paragraph]" },

    // Ravi: devops
    { by: "ravi", q: 5, tag: "#devops, #docker", prompt: "Write a production-ready Dockerfile for a [Node.js / Python] app. Use a multi-stage build, a non-root user, a small base image and proper layer caching. Explain each line briefly as a comment." },
    { by: "ravi", q: 4, tag: "#devops, #github", prompt: "Create a GitHub Actions workflow that runs lint and tests on every pull request, caches dependencies, and deploys to [platform] only when main passes. Add comments for any secret I need to configure." },
    { by: "ravi", q: 4, tag: "#devops, #debugging", prompt: "My service's latency jumped from 120 ms to 900 ms after a deploy. Here are the logs and the diff summary. Walk me through a step-by-step investigation plan, starting with the cheapest checks.\n\n[paste details]" },
    { by: "ravi", q: 3, tag: "#coding, #bash", prompt: "Write a bash script that backs up a folder to a timestamped .tar.gz, keeps only the last 7 backups, and logs what it did. Make it safe to run from cron." },

    // Zoe: fiction
    { by: "zoe", q: 5, tag: "#fiction, #storytelling", prompt: "Help me develop a short story. Ask me 6 questions, one at a time, about the main character's want, fear and secret. Then propose 3 possible plot twists that come from those answers, not from outside events." },
    { by: "zoe", q: 4, tag: "#fiction, #writing", prompt: "Rewrite this scene to show emotion through action and dialogue instead of telling. Keep the same events and length.\n\n[paste scene]" },
    { by: "zoe", q: 4, tag: "#storytelling, #worldbuilding", prompt: "Build a fantasy city for my novel: its history in 5 sentences, 3 districts with a distinct smell and sound, a local superstition, and a conflict brewing between two groups." },
    { by: "zoe", q: 3, tag: "#fiction", prompt: "Write a 100-word micro story that starts with \"The last train had already left\" and ends with a hopeful image. No dialogue." },

    // Mateo: sales / support
    { by: "mateo", q: 5, tag: "#sales, #email", prompt: "Write a cold email to [role] at [company type] about [product]. Under 90 words, one specific observation about their business, one clear benefit, and a low-pressure question as the CTA. Give 3 subject line options." },
    { by: "mateo", q: 4, tag: "#support, #customerservice", prompt: "Draft a reply to this angry customer email. Acknowledge the problem without blaming them, explain what we'll do and by when, and offer [compensation]. Warm but professional, under 150 words.\n\n[paste email]" },
    { by: "mateo", q: 3, tag: "#sales", prompt: "Role-play a discovery call. You are a busy [role] who is skeptical about [product]. Raise realistic objections. After 6 exchanges, step out of character and tell me what I did well and what I missed." },
    { by: "mateo", q: 3, tag: "#support", prompt: "Turn these 10 support tickets into an FAQ: group similar questions, write a clear answer for each in under 60 words, and suggest which ones should become help-center articles.\n\n[paste tickets]" },

    // extras to round out popular topics
    { by: "daniel", q: 4, tag: "#coding, #react", prompt: "Explain when to use `useEffect` in React and when not to. Give 4 common cases where people use it but shouldn't, with the better alternative for each." },
    { by: "sofia", q: 3, tag: "#marketing, #ads", prompt: "Write 5 Google Ads variations for [product]: headline (30 chars), second headline (30), description (90). Focus on [main benefit] and include the price in two of them." },
    { by: "priya", q: 4, tag: "#career, #coverletter", prompt: "Write a cover letter for [role] at [company] that doesn't start with \"I am writing to apply\". Connect two of my experiences to their job post and keep it under 250 words.\n\nJob post: [paste]\nMy background: [paste]" },
    { by: "kenji", q: 4, tag: "#imagegen, #portrait", prompt: "Editorial portrait of an elderly fisherman mending nets at dawn, weathered hands in focus, soft blue morning light, fog over the harbor, medium format, muted tones, 4:5" },
    { by: "arjun", q: 3, tag: "#data, #python", prompt: "Clean this messy dataset with pandas: standardize date formats, trim whitespace, fix inconsistent country names, and remove duplicate rows. Show the code and a before/after of 5 rows." },
    { by: "hannah", q: 4, tag: "#productivity, #habits", prompt: "Design a simple morning routine under 30 minutes for someone who [constraint]. Include what to do, why it helps, and what to skip on bad days." },
    { by: "lucas", q: 4, tag: "#learning, #explain", prompt: "Explain how [technology] works using an analogy from everyday life. Then list where the analogy is misleading." },
    { by: "omar", q: 4, tag: "#business, #pricing", prompt: "Help me price [product]. Ask me 5 questions about costs, customers and competitors first. Then propose three pricing tiers with names, prices, and what's included in each." },
    { by: "zoe", q: 3, tag: "#fiction, #poetry", prompt: "Write a short poem about [topic] in the style of a haiku sequence: five haiku that move from morning to night." },
    { by: "ravi", q: 3, tag: "#devops, #kubernetes", prompt: "Explain Kubernetes pods, deployments and services to a developer who only knows Docker Compose, mapping each concept to its Compose equivalent." },
    { by: "maya", q: 3, tag: "#ux, #research", prompt: "Analyze these 12 survey responses about our app. Group them into themes, count how many responses fit each theme, and quote one representative answer per theme.\n\n[paste responses]" },
];

// Template families for the generated variations: each slot is filled from its list.
export const TEMPLATES = [
    {
        tags: ["#writing", "#email"],
        text: "Write a {tone} email to {recipient} about {topic}. Keep it under {words} words and end with a clear next step.",
        slots: {
            tone: ["friendly", "formal", "concise", "warm but firm", "apologetic"],
            recipient: ["my manager", "a new client", "my landlord", "a teammate", "a vendor", "my child's teacher"],
            topic: ["a missed deadline", "a schedule change", "a price increase", "a project update", "a refund request", "taking a week off"],
            words: ["100", "120", "150"],
        },
    },
    {
        tags: ["#learning", "#explain"],
        text: "Explain {concept} to {audience} in {format}. Use one everyday example and avoid jargon.",
        slots: {
            concept: ["blockchain", "inflation", "machine learning", "photosynthesis", "how vaccines work", "the stock market", "black holes", "recursion", "supply and demand", "climate feedback loops"],
            audience: ["a 10-year-old", "my grandmother", "a busy executive", "a first-year student"],
            format: ["5 short bullet points", "a short story", "three paragraphs", "a simple analogy"],
        },
    },
    {
        tags: ["#coding"],
        text: "Write a {language} function that {task}. Include input validation, comments, and {extra}.",
        slots: {
            language: ["Python", "JavaScript", "TypeScript", "Go", "Java"],
            task: ["removes duplicates from a list while keeping order", "checks if a string is a palindrome", "parses a CSV line with quoted fields", "converts a date to a relative time like \"3 days ago\"", "chunks an array into groups of N", "validates an email address"],
            extra: ["three unit tests", "a time complexity note", "an example call", "edge case handling"],
        },
    },
    {
        tags: ["#marketing", "#copywriting"],
        text: "Write {count} {asset} for {product} aimed at {audience}. Highlight {benefit}.",
        slots: {
            count: ["3", "5", "10"],
            asset: ["Instagram captions", "ad headlines", "product taglines", "email subject lines", "push notifications"],
            product: ["a meal-kit service", "a budgeting app", "handmade candles", "an online yoga course", "a coworking space", "noise-cancelling headphones", "a plant delivery shop"],
            audience: ["busy parents", "college students", "remote workers", "small business owners", "first-time home buyers"],
            benefit: ["saving time", "saving money", "less stress", "feeling healthier", "looking professional"],
        },
    },
    {
        tags: ["#career", "#interview"],
        text: "Give me {count} likely interview questions for a {role} role and a strong sample answer for {which}.",
        slots: {
            count: ["5", "8", "10"],
            role: ["junior frontend developer", "product manager", "data analyst", "UX designer", "customer success manager", "marketing coordinator", "nurse", "teacher"],
            which: ["the hardest one", "each of them", "the first three"],
        },
    },
    {
        tags: ["#imagegen"],
        text: "{subject}, {setting}, {lighting}, {style}, highly detailed --ar {ratio}",
        slots: {
            subject: ["A red fox curled up asleep", "An old lighthouse keeper", "A tiny robot watering plants", "A vintage motorcycle", "A ceramic teapot", "A girl reading under a tree", "A futuristic tram"],
            setting: ["in a snowy birch forest", "on a rocky coast", "in a sunlit greenhouse", "on a neon-lit street in the rain", "on a wooden kitchen table", "in a misty mountain valley"],
            lighting: ["golden hour light", "soft overcast light", "dramatic rim light", "warm candlelight", "cool moonlight"],
            style: ["watercolor illustration", "35mm film photo", "Studio Ghibli inspired", "isometric 3D render", "oil painting", "minimalist line art"],
            ratio: ["3:2", "1:1", "4:5", "16:9"],
        },
    },
    {
        tags: ["#productivity"],
        text: "Create a {timeframe} plan to {goal}. Break it into weekly milestones and daily tasks under {minutes} minutes.",
        slots: {
            timeframe: ["2-week", "30-day", "6-week", "3-month"],
            goal: ["declutter my apartment", "build a reading habit", "prepare for a half marathon", "launch a newsletter", "learn basic photography", "clean up my finances", "finish my thesis draft"],
            minutes: ["20", "30", "45", "60"],
        },
    },
    {
        tags: ["#cooking"],
        text: "Give me a {diet} {meal} recipe that takes under {minutes} minutes and uses {ingredient}. Include a shopping list.",
        slots: {
            diet: ["vegetarian", "vegan", "gluten-free", "high-protein", "budget-friendly", "kid-friendly"],
            meal: ["breakfast", "lunch", "dinner", "snack"],
            minutes: ["15", "20", "30", "45"],
            ingredient: ["chickpeas", "leftover rice", "eggs", "spinach", "sweet potatoes", "tofu", "canned tomatoes", "chicken thighs"],
        },
    },
    {
        tags: ["#travel"],
        text: "Plan a {days}-day {style} trip to {place} in {month}. Include a daily itinerary, a rough budget, and one hidden gem.",
        slots: {
            days: ["2", "3", "5", "7"],
            style: ["budget", "family", "solo", "foodie", "slow-travel", "outdoors"],
            place: ["Lisbon", "Kyoto", "Mexico City", "Edinburgh", "Cape Town", "Hanoi", "Vancouver", "Istanbul", "Buenos Aires"],
            month: ["March", "May", "September", "October", "December"],
        },
    },
    {
        tags: ["#data", "#sql"],
        text: "Write a SQL query to find {question} from a table of {table}. Explain it line by line.",
        slots: {
            question: ["the top 10 customers by revenue", "month-over-month growth", "users who signed up but never ordered", "the average order value per country", "duplicate records", "the busiest hour of the day"],
            table: ["orders", "users and orders", "web events", "subscriptions", "support tickets"],
        },
    },
    {
        tags: ["#socialmedia"],
        text: "Write a {platform} post announcing {news}. Tone: {tone}. Add {extra}.",
        slots: {
            platform: ["LinkedIn", "X/Twitter", "Instagram", "Threads", "Facebook"],
            news: ["our new product feature", "a team hire", "a company milestone", "an upcoming webinar", "a customer success story", "our office move"],
            tone: ["excited", "humble", "playful", "professional"],
            extra: ["3 relevant hashtags", "a question to drive comments", "an emoji or two", "a clear call to action"],
        },
    },
    {
        tags: ["#fiction", "#storytelling"],
        text: "Write a {length} {genre} story about {premise}. {constraint}.",
        slots: {
            length: ["150-word", "300-word", "500-word"],
            genre: ["mystery", "sci-fi", "cozy fantasy", "horror", "romance", "slice-of-life"],
            premise: ["a librarian who finds a book that writes back", "the last person on a space station", "a town where it never stops raining", "two rivals stuck in an elevator", "a cat who can see ghosts", "a letter delivered 40 years late"],
            constraint: ["End with a twist", "Tell it only through dialogue", "Write it in second person", "Start in the middle of the action"],
        },
    },
    {
        tags: ["#finance"],
        text: "Explain {topic} in simple terms and give {count} practical tips for {person}. No product recommendations.",
        slots: {
            topic: ["emergency funds", "credit scores", "the 50/30/20 rule", "paying off debt with the snowball method", "retirement accounts", "budgeting with irregular income"],
            count: ["3", "5"],
            person: ["a recent graduate", "a freelancer", "a young family", "someone starting over at 40"],
        },
    },
];
