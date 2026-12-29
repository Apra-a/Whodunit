# Whodunit

An AI murder-mystery game. The AI invents the case and plays the suspects; the C# server keeps the truth, counts questions, checks the accusation and scores it.

```
whodunit/
├── backend/Whodunit.Api     ASP.NET Core 8 Web API (Controller → Service → Repository)
└── frontend                 React 18 + Vite + Axios + Framer Motion
```

## Run it

## Upgrading from the first version

1. **Keep your Gemini key:** open your *old* `Whodunit.Api.csproj`, copy the `<UserSecretsId>…</UserSecretsId>` line, and paste it into the new one inside `<PropertyGroup>` (there's a comment marking the spot). Or just run `dotnet user-secrets init` and `dotnet user-secrets set "Gemini:ApiKey" "your-key"` again.
2. **Delete `whodunit.db`** in `backend/Whodunit.Api`. The database has new columns (timer, nerves, clue quotes, score details) and is recreated on the next run. Your old cases and accounts will be gone.
3. In `frontend`, run `npm install` again.

**Backend** (needs the .NET 11 SDK)

1. Open `backend/Whodunit.Api/appsettings.json`.
2. Replace `YOUR_GEMINI_API_KEY_HERE` with your key from Google AI Studio.
3. Replace the `Jwt:Key` value with any random string of 32+ characters.
4. Run:

```bash
cd backend/Whodunit.Api
dotnet restore
dotnet run
```

Swagger opens at http://localhost:5080/swagger. The SQLite database (`whodunit.db`) is created on first run.

To keep the key out of source control, use user secrets instead of editing the file:

```bash
dotnet user-secrets init
dotnet user-secrets set "Gemini:ApiKey" "your-key"
```

**Frontend** (needs Node 18+)

```bash
cd frontend
npm install
cp .env.example .env      # points at http://localhost:5080/api
npm run dev
```

Open http://localhost:5173.

## Testing phase 1 in Swagger alone

1. `POST /api/auth/register` with `{ "username": "sam", "password": "secret1" }`.
2. Copy the `token`, click **Authorize**, paste it.
3. `POST /api/cases` with `{ "theme": "Village wedding", "difficulty": "Medium" }`.
4. `POST /api/cases/{id}/ask` with `{ "suspectId": "s1", "question": "Where were you at midnight?" }`.
5. `POST /api/cases/{id}/accuse` with `{ "suspectId": "s2" }`.

## Backend architecture

| Layer | Folder | Job |
|---|---|---|
| Controllers | `Controllers/` | HTTP only: read the user id, call a service, return the result |
| Services | `Services/` | Game rules: question limits, clue discovery, verdict, scoring, what the browser may see (`CaseMapper`) |
| Repositories | `Repositories/` | All EF Core queries, behind interfaces (`IRepository<T>` plus one per entity) |
| AI | `AI/` | `GeminiClient` (HTTP, timeout, one retry) and the three agents |
| Data | `Data/AppDbContext.cs` | EF Core + SQLite |

### Endpoints

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | Get a JWT |
| POST | `/api/cases` | Write a new case (1 AI call) |
| GET | `/api/cases` | Your games with scores |
| GET | `/api/cases/{id}` | Public case file (no culprit until closed) |
| POST | `/api/cases/{id}/ask` | Question a suspect (1 AI call, costs 1 question) |
| POST | `/api/cases/{id}/accuse` | Verdict in plain C#, then the narrated reveal (1 AI call) |
| POST | `/api/cases/{id}/timeout` | Countdown hit zero: server checks its own clock and closes the case as cold |
| GET | `/api/profile` | Career points, rank and progress to the next rank |
| PUT | `/api/cases/{id}/notes` | Save notebook notes |
| GET | `/api/leaderboard` | Top detectives |

### How the risks from the outline are handled

- **Jailbreaks.** Innocent suspects' prompts never contain the culprit. Only the culprit's own prompt holds the truth. Player messages are framed as in-world dialogue.
- **Fake clues.** A suspect can only "reveal" clue ids it actually holds; the server filters everything else out.
- **Contradictions.** Each suspect call re-sends the character sheet and shared facts, not just chat history.
- **Bad case JSON.** `CaseValidator` checks the structure (one culprit, valid ids, clues pointing at real suspects, at least one real clue against the culprit) and the writer retries up to 3 times with the errors fed back.
- **Slow or failed calls.** 45s timeout, one retry on timeouts/429/5xx, friendly `{ error }` messages. A question is only charged after the AI answers. The narrator has a plain-text fallback.

### About Microsoft Agent Framework

The agents depend on `IGeminiClient`, not on Gemini directly. Agent Framework is still moving quickly, so this version calls the Gemini REST API itself to keep the build stable. To switch, write a new `IGeminiClient` implementation that wraps an Agent Framework / `Microsoft.Extensions.AI` chat client pointed at Gemini, and change the one registration line in `Program.cs`.

### Scoring

Every case is scored out of **1000**, so a number always means the same thing:

| Part | Points |
|---|---|
| Right culprit | 500 |
| Questions to spare | up to 250 (share of questions unused) |
| Time on the clock | up to 150 (share of time left) |
| Evidence found | up to 100 (share of hidden clues found) |

A wrong accusation or a cold case scores 0. Stars and a title come from the total: 850+ Master detective (5 stars), 750+ Sharp detective (4), 650+ Solid police work (3), 575+ Got there in the end (2), otherwise A lucky hunch (1).

| Difficulty | Questions | Countdown |
|---|---|---|
| Easy | 15 | 15 min |
| Medium | 12 | 12 min |
| Hard | 10 | 8 min |

Career rank grows with your total points: Rookie, Constable (1,500), Sergeant (4,000), Inspector (8,000), Chief Inspector (14,000), Superintendent (22,000), Legend of the Yard (32,000).

The countdown is server-authoritative: the browser only displays it. Questions and accusations arriving after the deadline (plus 10 seconds of grace) are refused and the case goes cold.

## Frontend

- **Axios**: `src/api/client.js` (base URL, JWT interceptor, error normalising, auto-logout on 401) and `src/api/whodunit.js` (typed calls).
- **Look**: a detective's desk at night. Green baize, manila folders, carbon-blue typewriter ink, a desk lamp; evidence red only for accusations.
- **Faces**: `SketchPortrait.jsx` draws each suspect as a noir police sketch in SVG from the appearance the Case Writer gives them (gender, hair, facial hair, accessory, build, age). Small details come from a seed of the name, so a suspect always looks the same. Faces blink, and as nerves rise the brows lift, the eyes dart and sweat appears.
- **Sound**: `src/audio/engine.js` synthesises everything in the browser: rain, vinyl crackle, a slow minor-key jazz loop, typewriter keys, match strikes, stamps, a ticking clock in the last minute. Music is off until you click the gramophone in the top bar.
- **Nerves**: each answer tells the server how rattled the suspect was. Innocent people get rattled near their secrets too, so nerves are a hint, not a giveaway.
- **Clues**: when a suspect lets something slip, the words are underlined in red pencil and an evidence tag hangs off the reply. New clues drop onto the evidence board in the case file, with red string back to whoever let them slip.
- **Animations**: the lamp glow follows your cursor and flickers now and then; case folders swing open; suspect photos are clipped on at hand-pinned angles; replies type themselves out; questions-left is a row of matches that burn down as you ask; clues flutter in as paper scraps; the accused gets circled in red pen; the verdict is stamped and the page shakes. All motion respects "reduce motion".

## Troubleshooting Gemini

**Check which models work right now.** With the backend running, open http://localhost:5080/api/health/ai (Development only). It sends a one-word prompt to each configured model and returns something like:

```json
[
  { "model": "gemini-3.5-flash-lite", "ok": false, "httpStatus": 503, "detail": "This model is currently experiencing high demand...", "milliseconds": 5120 },
  { "model": "gemini-3.1-flash-lite", "ok": true,  "httpStatus": 200, "detail": "Working", "milliseconds": 840 }
]
```

| What you see | What it means | What to do |
|---|---|---|
| `503` "experiencing high demand" | Google's free-tier servers for that model are overloaded. Not your code, not your key. | Nothing; the client retries and falls back automatically. If every model shows 503, wait a few minutes. |
| `429` | You've hit the free-tier rate limit (requests per minute or per day) | Wait a minute. Per-day limits reset at midnight Pacific time. |
| `404` or "model not found" | That model name isn't available to your key | Remove it from `Gemini:FallbackModels`, or replace it with a model listed in AI Studio |
| `400`/`403` mentioning the API key | The key is wrong, revoked or not set | Create a new key in AI Studio and run `dotnet user-secrets set "Gemini:ApiKey" "your-key"` |
| "The Gemini API key isn't set" | The backend can't find the user secret | Run the user-secrets command inside `backend/Whodunit.Api`, and check the `UserSecretsId` line is in the `.csproj` |

The models are set in `appsettings.json`:

```json
"Model": "gemini-3.5-flash-lite",
"FallbackModels": [ "gemini-3.1-flash-lite", "gemini-flash-lite-latest" ]
```

Avoid putting the bigger Flash models in the fallback list on the free tier: their daily limit is small, and one game uses about 14 calls.
