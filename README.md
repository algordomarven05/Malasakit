# Malasakit Center Queue System

A responsive, browser-based queue system for a Malasakit Center. It separates queues by assistance program and supports kiosk ticketing, staff calls, now-serving display, and program management.

## Available programs

The initial kiosk includes:

- PCSO
- DSWD
- MAIFIP from DOH
- MAIP
- PhilHealth
- Other Assistance

## Run locally

Open `index.html` in a modern browser, or serve the folder:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Features

- Independent queue number per program
- Printable kiosk tickets
- Multiple staff counters
- Call next, recall, and complete actions
- Live now-serving display
- Add or remove programs
- Automatic reset of waiting data when the calendar date changes
- Browser local storage for the current system data

## GitHub Pages

From repository **Settings > Pages**, select **Deploy from a branch**, choose `main`, and use the `/ (root)` folder.

## Current limitation

This is a local/browser prototype. Queue data is stored only in the browser that opens the app. For multiple counters or publicly deployed displays to share state, connect the app to a backend database and real-time service.
