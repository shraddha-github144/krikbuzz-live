# Krikbuzz Live
Live cricket match centre with AI.

- Web: https://krikbuzz-live-tau.vercel.app
- API: https://krikbuzz-live-rl0j.onrender.com

## Setup
Server: `cd server`, `npm install`, copy `.env.example` to `.env`, `node index.js`
Client: `cd client`, `npm install`, `npm run dev`

## Tests
With the server running: `cd server`, `node --test`
Load test (50 clients, live link): `node server/loadtest.js` from the main folder
Result on 26 Dec: 50/50 connected, 10/10 balls reached all, 37 ms spread between clients

## Feature status
- Done: auth and roles, live feed, replay, predictions, leaderboard, chat with rate limit and moderation, AI commentary, Ask the match
- Limited: simulate endpoint only checks admin access (the simulator runs by itself)
- Limited: AI commentary can lag up to a minute and falls back to basic lines
- Bonus: voice "Ask the match" (tap Speak; needs a browser with speech recognition, such as Chrome, and mic permission)
- Bonus: offline PWA scorecard (open the site once online, then it shows the last saved score offline)
- Not done:Redis scaling, innings summary, wicket push notifications

## AI usage log
- Claude: stack advice, debugging
- Gemini: commentary, chat moderation, Ask the match
- Checked by me:ran the features locally and on the live links
- Problems fixed: port already in use, laptop and live data mixing, invalid API key, daily AI quota, moderation code accidentally removed

## Demo Accounts
- Admin: fana@demo.com / 123456
- Fan: fanb@demo.com / 12345678

## Contributors
Note: Shraddha7171 (laptop, college email) and shraddha-github144 are both my accounts.