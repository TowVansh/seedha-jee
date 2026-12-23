# Seedha JEE

Short, hands-on JEE lessons. First lesson: electric flux and Gauss's Law.

Students tilt a plate in a field, drag charges in and out of a sphere, solve a cube-corner problem one step at a time, and get told which mistake they made. No login. Answers stay on the device.

- `physics.js`: field and flux calculations
- `questions.js`: questions, with feedback for each wrong option
- `app.js`, `style.css`, `index.html`: the page

## Checks

    node --test test/physics.test.mjs
    py test/page_check.py URL OUTDIR

The first checks every numerical answer by direct integration. The second uses the page as a phone user (needs Playwright and Chrome).

Idea and direction: TowVansh. Built with AI assistance (Claude Code).
