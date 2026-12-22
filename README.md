# TransitGo

A public transport route planner built with HTML, CSS and JavaScript. It helps users compare journeys across a fictional bus network of 15 stops and five routes.

## Features
- Search for departure and destination stops.
- Compare up to three journeys with estimated travel times, transfers and stop counts.
- View directions and transfer instructions.
- Explore the interactive SVG network map with zoom and drag controls.

## How it works
The planner searches possible routes without revisiting stops, adds four minutes per transfer and ranks journeys by estimated travel time, then by number of legs.

## Run
Open `index.html` in a modern browser. No installation or internet connection is required.

## Files
- `index.html` — page structure
- `style.css` — layout and styling
- `routes.js` — bus network data
- `planner.js` — route search and ranking
- `script.js` — browser interactions and map display

The network is fictional and travel times are fixed. The app does not use live transport data.
