# Show the available recipes.
default:
    @just --list

# Install locked dependencies on first use, or when the lockfile changes.
[private]
deps:
    @if [ ! -f node_modules/.package-lock.json ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then npm ci; fi

# Open the Local URL on this computer, or Network on the same Wi-Fi.
run: deps
    npm run dev -- --host 0.0.0.0

# Check types and lint the project.
check: deps
    npm run check

# Create an offline-capable production build.
build: deps
    npm run build

# Try the production game locally.
preview: build
    npm run preview -- --host 0.0.0.0

# Exercise the production build with mouse and touch.
test: build
    npx playwright install --only-shell chromium
    npm test
