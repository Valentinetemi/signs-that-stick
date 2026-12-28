# Blockers

`SIGNSPEAK_API_KEY` is not present in this build VM.

Live calls to Sign Speak were not verified here:

- `POST /v1/files` and file ready polling
- `POST /v1/sign/translations` with `iris.5.glance` and `GET /v1/sign/translations/{id}`
- `POST /v1/sign/generations` and `GET /v1/sign/generations/{id}`

The app still builds, starts, and passes automated tests. Learn mode falls back to how to cues and Lifeprint links. Judges can finish the loop with **Demo / Sample Clip**, which returns labeled sample IRIS text.

Add `SIGNSPEAK_API_KEY` as a server or published app secret to enable live avatar generation and recognition. Do not retry live calls in a loop until that key is available.
