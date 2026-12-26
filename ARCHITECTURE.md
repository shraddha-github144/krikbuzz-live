# Architecture

## Diagram
```mermaid
flowchart LR
  Fan[React app on Vercel] -->|REST| API[Express API on Render]
  Fan <-->|WebSocket /ws| Hub[WebSocket hub]
  Sim[Ball simulator] --> DB[(MongoDB Atlas)]
  Sim --> Hub
  API --> DB
  API --> AI[Gemini]
  Sim --> Com[Commentary batch] --> AI
```

## Data model
- users: email (unique), name, password (bcrypt hash), role
- balls: matchId + seq (unique), game, innings, over, batter, bowler, runs, extra, wicket, score, commentary; deleted after 1 day
- predictions: userId, matchId, game, innings, over (unique together), bucket, points
- messages: matchId, name, text

## Reconnect
The client sends the last seq it saw. The server queues live balls, sends the missed ones from the database in order, then the queued ones.

## Stopping invented stats
Code calculates the stats and the AI only words them. Answers containing a number not found in the data are rejected. This cannot catch a real number used wrongly. Commentary prompts forbid extra details, but prompts are not a guarantee.

## Trade-offs
- One server instance: simple, but the rate limit is kept in memory and the hub cannot scale out.
- AI commentary runs once a minute to save free quota, so it lags.
- If moderation AI is unavailable, only a small word list protects chat.
- Free hosting can sleep or restart.
- Login token is kept in localStorage: simple, but exposed if there is an XSS bug.

## At 100,000 fans
The single server's connections and fan-out would break first, then database reads when many fans reconnect together. Next steps: several hub instances with Redis pub/sub, a load balancer, and a cache of recent balls.