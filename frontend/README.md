# Commodity Intelligence Assistant Frontend

Next.js dashboard for the hackathon MVP.

## Run

```bash
cd /Users/rinitjain/commodity-intelligence-assistant/frontend
npm install --cache ./.npm-cache
cp .env.local.example .env.local
npm run dev
```

Open:

- [http://127.0.0.1:3000](http://127.0.0.1:3000)

## Notes

- The dashboard calls the backend `POST /refresh-intelligence` endpoint when the refresh button is used.
- Source links in the intelligence feed and trader brief open in a new tab.
- If `npm run dev` shows `EMFILE` watch-limit warnings on your machine, run `npm run build && npm run start` instead.
