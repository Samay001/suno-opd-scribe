# Suno · OPD Scribe

Next.js MVP for synthetic Indian OPD consultations. Capture or upload audio, paste a transcript, or load the built-in sample. Sarvam Saaras v4 batch transcription supplies speaker labels and timestamps. OpenAI extracts an editable clinical draft with source segment IDs. A doctor resolves review items and approves the final note, which is saved in MongoDB Atlas. Audio stays in the browser; the app does not write audio to MongoDB.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `OPENAI_API_KEY`, `SARVAM_API_KEY`, and `MONGODB_URI` in `.env.local`. Use an Atlas M0 free cluster, create a database user, and allow the app server's IP in Atlas Network Access. The database and collection are created when the first approved note is saved (`suno_scribe.consultations` by default). Never prefix server secrets with `NEXT_PUBLIC_`.

For Compass, install the [official MongoDB Compass package](https://www.mongodb.com/try/download/compass) for your desktop OS and paste the same Atlas connection string into Compass. Compass is only a database GUI; it is not required by the deployed app.

## Demo flow

1. Open the built-in synthetic sample to explore the interface immediately.
2. Record or upload audio, then wait for the batch transcription. Alternatively, paste one utterance per line with `Doctor:` or `Patient:` prefixes.
3. Generate the draft, click evidence badges to inspect supporting utterances, edit facts, mark review items, and add doctor observations.
4. To replay a recording or upload later, check **Keep audio in this browser for replay** before approval. The optional copy stays in IndexedDB on the current device and origin.
5. Choose **Review & approve** to save to MongoDB and open the call in **Dashboard** (`/dashboard`). Search clinical notes and transcripts, follow evidence badges, review issues, copy or print a note, or start a new consultation.

The dashboard shows approved calls, approvals today (IST), estimated transcript time and documented facts across all visible calls. Time is summed from the last segment end of each timed transcript, including samples. Entries without timestamps contribute no time.

Do not enter real patient data. Ask for consent from every person in a synthetic recording. The app sends uploaded audio to Sarvam and transcripts to OpenAI. Check those providers' retention policies before any non-demo deployment.

## Known MVP limits

- Sarvam processing is asynchronous. Speaker labels are inferred as doctor or patient by the extraction model; unknown roles remain unknown.
- Transcript paste has no audio timestamps, so evidence links show text only.
- Evidence IDs are checked against the transcript, but a valid ID does not prove a clinical interpretation. Doctor review is required.
- The public demo needs usage limits and abuse protection at deployment before wide sharing.
- This demo uses a browser cookie for history access, with a one-year lifetime renewed on approval. Clearing cookies or changing browsers loses access to new records. Clearing site storage removes local audio. There are no user accounts.
- Earlier demo records without an owner are visible when running `npm run dev` on localhost. They have no saved audio. Production shows only calls associated with the current browser.
