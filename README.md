# Seedha JEE

Short, hands-on JEE lessons. First lesson: electric flux and Gauss's Law.

A 137-second narrated 3D video where almost every spoken word has its own picture, then practice: drag charges in and out of a sphere, solve a cube-corner problem, and get told which mistake you made. No login. Answers stay on the device.

- `physics.js`: field and flux calculations
- `questions.js`: questions, with feedback for each wrong option
- `app.js`, `style.css`, `index.html`: the page

## Making a video

- `video/gauss/script.txt`: the narration; `[cue]` marks the word a picture waits for
- `video/gauss/scene3d.js`: the pictures, drawn from the times of those words
- `video/gauss/sounds.json`: which sound sits on which word
- `video/kit.js`: the shared look (charges, arrows, surfaces, window, hand, lettering), drawn with three.js
- `video/field.js`: field lines and surfaces; every number on screen is counted from these
- `video/voice.py`, `video/speak.py`: speech from a made-up teacher voice (Qwen3-TTS, Apache 2.0) and the time of each word (Whisper)
- `video/sound.py`: quiet sound effects under the voice
- `video/render3d.py`: contact sheets, a list of every number painted, and the film
- `video/cloud.py`: sends the heavy steps to a free Kaggle machine
- `video/finish.py`: adds sound, poster and captions

## Checks

    node --test test/*.test.mjs
    py video/render3d.py gauss video/build_f numbers
    py test/page_check.py URL OUTDIR

The first checks every numerical answer by direct integration and every number the video says against the drawing. The second lists each number the film paints with its time. The third uses the page as a phone user (needs Playwright and Chrome).

Idea and direction: TowVansh. Built with AI assistance (Claude Code).
