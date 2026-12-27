# Resume to Interview (AG Hackathon, test version)

Helps senior commercial leaders turn a dated CV into an evidence-based value proposition and an executive CV.

**Built so far:** every screen. **Live at:** https://resume-to-interview-sigma.vercel.app (testers also need the invite code).

## Try it on this Mac

**Practice mode** needs no key and costs nothing. A simple stand-in plays the part of the AI, so the wording is basic. It includes one invented figure (37%) on purpose, so you can see the app catch it.

    ./start.sh practice

Then open http://localhost:3000/?invite=practice

**Real AI** needs an Anthropic API key, which is like a password that lets this app use the AI and bills your account.

1. Sign in at https://platform.claude.com, open API keys and create a key. Set a monthly spending limit while you are there.
2. Open the file `.env.local` in this folder. Paste the key straight after `ANTHROPIC_API_KEY=` and save. Do not send the key to anyone or paste it into a chat.
3. Stop practice mode if it is running, then run `./start.sh` and open the link it shows.

Only one mode can run at a time.

## Put it online

1. Create an account at https://vercel.com. Vercel's free plan is for personal, non-commercial use only, so choose Pro for company use.
2. Run `./go-live.sh login` and approve the sign-in in your browser.
3. Run `./go-live.sh`. It creates the project, stores your key and invite code as secrets, and puts the app online.
4. Send testers the web address followed by `/?invite=` and the code from `.env.local`.

Run `./go-live.sh` again after any change. To shut testers out, change `INVITE_CODE` in `.env.local` and run it again.

## Where to change things

| To change | Open |
| --- | --- |
| The AI model | `lib/config/ai.ts` |
| "CV", spelling, currency, Indeed address | `lib/config/market.ts` |
| What the AI is told to do | `lib/server/prompts.ts` |
| The business situations candidates choose from | `lib/config/businessContext.ts` |
| The commercial profiles (Hunter, Farmer, Miner and so on) | `lib/config/salesStyle.ts` |
| The sample candidate | `lib/sample.ts` |

## How privacy works

- Files are read in the browser and never uploaded. Names are kept in the page's memory only, so a refresh forgets them.
- Only text the candidate has checked is sent, and each request is cleaned again just before it leaves.
- The server checks the invite code first, stores nothing and logs only the type of any error.
- Automatic removal can miss things. The candidate's own check matters.

## Tests

`npm test` runs the checks on removal and evidence. All test data is fictional.
