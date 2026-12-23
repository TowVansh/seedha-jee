# Seedha JEE

Short JEE videos where almost every spoken word has its own picture, each with something to drag or build and practice questions that tell you which mistake you made. No login. Answers stay on the device.

The first chapter is Electrostatics. Maths and Chemistry start with one lesson each: Complex Numbers, and Shapes of Molecules. The order is that of `pages/lessons.json`, and a lesson appears on the site once its film is in `media/`.

- `pages/`: the list of lessons, each lesson's own part of its page, and `build.py`, which writes `index.html` and one page per lesson
- `lesson.js`: what every lesson page shares: the video that stops at its question, question cards, the result
- `coulomb.js`, `efield.js`, `gauss.js` and so on: the thing to drag in each lesson; `questions-*.js`: questions, with feedback for each wrong option
- `physics.js`: field and flux calculations; `style.css`: the look; `media/`: films, posters, captions

## The map

What to teach before what, for the whole of JEE Main and Advanced. `map.html` shows it.

- `map/maths.txt`, `map/physics.txt`, `map/chemistry.txt`: every lesson with its one idea and the lessons it builds on; `map/order.txt`: the chapters in teaching order; `map/films.txt`: lessons taught inside another lesson's video
- `map/syllabus-main.txt`, `map/syllabus-advanced.txt`: the official topics (JEE Main 2027, JEE Advanced 2026) and the lessons that cover each one
- `py map/map.py next`: the lessons to make next; `py map/map.py show flux`: one lesson; `py map/map.py check`: every need exists and comes earlier, every topic has a lesson, and the pairs in `map/pairs.txt` hold

## Making a video

Each lesson has a folder in `video/`:

- `script.txt`: the narration; `[cue]` marks the word a picture waits for, `(+0.5)` holds the sentence before it half a second longer
- `scene3d.js`: the pictures, drawn from the times of those words
- `sounds.json`: which sound sits on which word; `says.json`: the numbers the voice says; `numbers.js`: the arithmetic behind the pictures, so it can be tested

Shared by all lessons:

- `video/kit.js`: the shared look (charges, arrows, surfaces, window, hand, lettering), drawn with three.js
- `video/field.js`: field lines and surfaces; every number on screen is counted from these
- `video/voice.py`, `video/speak.py`: speech from a made-up teacher voice (Qwen3-TTS, Apache 2.0) and the time of each word (Whisper)
- `video/align.py`: finds exactly when each marked word starts (forced alignment)
- `video/fit.py`: speeds up a slow reading a little and adds the longer pauses
- `video/clock.js`: moving pictures on words; `video/parts.js`: more parts several lessons share
- `video/sound.py`: quiet sound effects under the voice
- `video/render3d.py`: contact sheets, a list of every number painted, and the film
- `video/cloud.py`: sends the heavy steps to a free Kaggle machine
- `video/finish.py`: adds sound, poster and captions, and rebuilds the pages
- `video/make.py`: runs all of the above, one command each for the voice, the sound and the film
- `video/words.py`: reads the script the same way for all of these

## Checks

    node --test test/*.test.mjs
    py video/render3d.py gauss build_gauss numbers
    py video/check_film.py video/gauss video/build_gauss media/gauss.mp4 ffmpeg listen
    py test/serve.py
    py test/page_check.py http://127.0.0.1:8123/ OUTDIR
    py test/map_check.py http://127.0.0.1:8123/ OUTDIR
    py test/ask_view.py http://127.0.0.1:8123/ OUT.png gauss

The first checks every numerical answer by direct integration and every number the video says against the drawing. The second lists each number the film paints with its time and compares it with what the voice says (`video/gauss/says.json`); it also finds pictures that stand still or jump, before any film is drawn. The third checks the finished film: nothing black or frozen, loudness, and that each word is heard when its picture appears. The next two serve the site and use it like a student, on a phone, a desktop and in dark mode (needs Playwright and Chrome). The last shows each film at its question with the answer buttons on top, at phone size.

Idea and direction: TowVansh. Built with AI assistance (Claude Code).
