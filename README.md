# Survival Dutch: start here (for the human)

## Setup (once)
1. Install Node.js (current LTS), Git, VS Code and OpenCode.
2. Clone the repo:
   `git clone https://github.com/Place4you/Gezellig-Go.git`
3. Copy everything INSIDE the kit folder into the cloned `Gezellig-Go` folder, including the
   hidden `.opencode` folder. If a README.md already exists there, keep both (rename this one
   to CONTRIBUTING.md).
4. Open `Gezellig-Go` in VS Code, check `git status`, then:
   `git add -A`, `git commit -m "Add project kit"`, `git push -u origin HEAD`
5. Run `opencode` in the VS Code terminal and pick a model with `/models`.

## This repo is public
Never commit passwords, keys, personal data, voice recordings or tester notes with names.
Name a content reviewer only with their permission.

## Daily routine
1. `/status`  : where are we?
2. `/next`    : build ONE task.
3. `/review`  : independent check (switch to a different model first).
4. You test it in the browser. If it works, tell the agent "approved, commit".
5. Start a new session for the next task.

## Cost
No paid API is needed by the app: static site, pre-generated audio, data stored in the browser.
The coding model is separate. OpenCode's free models are time-limited, rotate, and may use your
prompts for training. Never paste passwords, keys or personal data. If they disappear, pick
another free model or run a local one with Ollama (needs a capable computer).

## Your jobs (the agent cannot do these)
- Get a fluent Dutch speaker to review the content (a friend or a language-exchange partner).
- Test on a real phone.
- Test with 5-10 newcomers at the end of Phase 4.
- Approve each phase gate in docs/PLAN.md.
