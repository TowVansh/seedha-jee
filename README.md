# Seedha JEE

Short, hands-on JEE lessons. First lesson: electric flux and Gauss's Law.

A two-minute narrated video where almost every spoken phrase has its own picture, then practice: drag charges in and out of a sphere, solve a cube-corner problem, and get told which mistake you made. No login. Answers stay on the device.

- `physics.js`: field and flux calculations
- `questions.js`: questions, with feedback for each wrong option
- `app.js`, `style.css`, `index.html`: the page

## Making a video

- `video/gauss/script.txt`: the narration; `[cue]` marks the word a picture waits for
- `video/gauss/scene.js`: the pictures, drawn from the cue times
- `video/voice.py`: speech (Kokoro, Apache 2.0) and cue times
- `video/render.py`: contact sheets for checking, then the MP4
- `video/finish.py`: poster and captions

## Checks

    node --test test/physics.test.mjs
    py test/page_check.py URL OUTDIR

The first checks every numerical answer by direct integration. The second uses the page as a phone user (needs Playwright and Chrome).

Idea and direction: TowVansh. Built with AI assistance (Claude Code).
