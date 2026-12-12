# Quadra

Time management, made simple and private. A responsive Eisenhower matrix for your personal life and work.

- Move tasks between **Do first**, **Schedule**, **Delegate**, and **Let go** with the visible **↑ / ↓** buttons, by dragging, or through the **•••** menu. Promote moves one step toward Do first; lower moves one step toward Let go. Arrows stop at either end.
- Delete directly from a task’s trash button; **Undo** restores it. The compact layout keeps more of the matrix in view.
- Keep separate **Personal** and **Work** spaces. **Work** opens by default, including after reloading. Change a task’s space in its editor.
- Open **Calendar** for a month view of active tasks by due date. Pick a day to see its agenda, then add or edit tasks there. Calendar creation fills the selected date and starts in Schedule. Use the arrows to change months or Today to return to the current day. Tasks without dates appear below the calendar; edit one to schedule it. On phones, date counts and colored dots summarize the month, with full tasks in the day agenda.
- Navigate calendar days with arrow keys; Home/End jump to the start/end of the week and Page Up/Down change months. The calendar shares the matrix’s tasks, local storage, completion, search, and Personal/Work separation.
- Open **Timer & stopwatch** and choose **Timer** to sound an alert after the minutes and seconds you set (1 second to 24 hours). Turn on **Repeat** to sound at that interval until you stop it. Choose a sound and volume, and use **Test sound** to check them. The timer keeps running while you use other pages or browser tabs; keep Quadra open, since closing or reloading it stops the timer.
- Choose **Stopwatch** on the same page to time something to the hundredth of a second. Pause and resume it, or mark laps with their own and total times. It also keeps running on other pages and alongside the timer; reloading Quadra clears it.
- Add tasks with notes and optional due dates; search titles and notes or sort by date/name.
- Complete tasks, review completed tasks, reopen them, and undo completion or deletion.
- Export and restore both spaces from **Workspace settings** (the profile icon). Restoring asks before replacing existing tasks.
- Keyboard shortcuts: **N** to add, **/** to search, **Esc** to close dialogs. All task actions are also available by keyboard and touch.

A few editable example tasks are included on the first visit. **Delegate** is a planning category; it does not send or assign tasks to someone else. Due dates are organizational labels, not reminders or notifications; use Timer for a sound alert.

## Develop

Requires Node.js **22.12+** (Node **24** recommended) and npm. No API keys, accounts, database, or backend services are required.

```sh
npm ci
npm run dev
```

In a cloud sandbox whose home directory is read-only, use a writable npm cache:

```sh
npm ci --cache /workspace/.npm-cache
```

```sh
npm run build        # TypeScript check and production build in dist/
npm run preview      # Serve the production build locally
npm run format:check # Check source formatting
```

Deploy `dist/` to any static web host after building. Assets and fonts are bundled locally; the app does not use external font services or analytics.

## Browser tests

Tests cover task creation/editing, moving, workspace separation, saving across reloads, completion/undo, search/sorting, backup restoration, storage errors, responsive layout, and accessibility.

```sh
npx playwright install chromium
npm test
```

If Chromium is already installed, use it without downloading another browser:

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm test
```

Playwright starts a development server automatically if needed. Tests use isolated browser storage and do not change your actual tasks.

## Data and privacy

Timer length, repeat, sound, and volume are remembered separately under `quadra.timer.v1`, shared by both spaces, and are not part of backups.

Tasks are stored as a versioned JSON document in this browser’s `localStorage` under `quadra.tasks.v1`. Both spaces are included in exports. No task content is sent to a server. There is no account, cloud synchronization, or cross-device storage.

Data is specific to the browser profile and site origin. Clearing site data removes tasks. Private browsing may discard them when the window closes. Anyone with access to the same browser profile can view them. Keep exported backups when switching devices or clearing browser data; browser storage is not encrypted or a backup service. If saving fails, a visible message explains that changes are only in memory and offers export.
