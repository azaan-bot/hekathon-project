# AI Fitness Coach Backend (MongoDB)

- **Database**: MongoDB
- **AI**: Google Gemini
- **Auth**: Supabase (frontend) + local JWT

## Requirements

1. MongoDB running locally (or MongoDB Atlas URI)
2. Node.js installed

## Setup

```bash
npm install

# Make sure MongoDB is running, then:
npm run seed
npm run dev
```

## .env

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ai-fitness-coach
JWT_SECRET=AiFitnessCoach_Secret_Key_2026_xK9pL2mN8qR4
GEMINI_API_KEY=your_key
```

## Admin

- Email: `adminfitness@gmail.com`
- Password: `admin123`

## MongoDB install (Windows)

1. Download: https://www.mongodb.com/try/download/community
2. Install & start MongoDB service
3. Or use MongoDB Atlas (cloud) free tier
