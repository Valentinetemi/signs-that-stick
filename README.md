# Signs that stick

Spaced retrieval ASL practice for hearing family members of Deaf people. Built for The IRIS 5 Hackathon (Sign Speak). No login and no database: progress and family signs stay in `localStorage`.

## Sign Speak API summary

Recognition takes a sign language clip and returns English text.
1. Authenticate with `Authorization: Bearer` and a secret key kept on the server.
2. Upload the clip with `POST /v1/files` (`purpose=input` before `file`), then poll `GET /v1/files/{id}` until `ready`. Inline `data` plus `mime_type` also works for small clips.
3. Start recognition with `POST /v1/sign/translations` using `model: iris.5.glance` and `input.file_id`. The call returns `202` and `status: queued`.
4. Poll `GET /v1/sign/translations/{id}` until `completed`, `failed`, or `canceled`.
5. A completed job returns `text`, timed `segments`, `confidence`, and `usage`.

Generation takes English text and returns an ASL avatar video.
1. Authenticate the same way, on the server only.
2. Start generation with `POST /v1/sign/generations` using `model: slg.3.md`, `input.text`, and an avatar such as `default-female`.
3. The call returns `202` and `status: queued`.
4. Poll `GET /v1/sign/generations/{id}` until the job finishes.
5. A completed job returns `output.url` (short lived), `segments`, and `usage`. This app caches each generated starter or family clip so the same phrase is generated at most once per cache lifetime.

## Practice loop

1. **Learn.** First encounter shows the English phrase and an ASL avatar video from the generation proxy. If `SIGNSPEAK_API_KEY` is missing, the app shows a how to cue and a Lifeprint reference link.
2. **Try.** Record with the webcam, upload a clip, or load **Demo / Sample Clip**.
3. **Check.** The server sends the clip to IRIS 5 `iris.5.glance`, grades with normalized synonym matching, and always shows the raw English IRIS returned.
4. **Remember.** An exponential forgetting model schedules the next review. Wrong answers return quickly. Right answers space out as stability grows.
5. **Test.** After a sign has been passed once, the demo video stays hidden. **Show hint** reveals it and marks the card for review.

Moments: Breakfast, Bedtime, Feelings, All due, and Our family. Add household phrases in Our family.

## Run locally

```bash
npm install
npm run dev
```

Set `SIGNSPEAK_API_KEY` in the server environment. Never put the key in browser code.

```bash
npm test
npm run build
npm start
```

## Demo mode for judges

Open the app, pick a sign, click **Demo / Sample Clip**, then **Check my sign**. The result is labeled sample IRIS text so the full loop works without ASL or a webcam.
