# Run HemoCare (frontend connected to backend)

Needs Node.js 22 or newer. From this folder:

    cd backend
    npm install
    npm run setup                # creates the database, accounts and sample data
    cd ..
    node dev.mjs                 # web app on http://localhost:8443

Passwords are printed once and saved in `backend/credentials.txt`. Keep that file private.
Before real use: `npm run setup -- --reset --no-data` gives an empty database (old one is kept).

Other modes: `node dev.mjs electron`, `node dev.mjs build`. Backend tests: `cd backend && npm test`.

Not stored: donor "Phénotype", questionnaire details, "notified" marks, lab results and volume.
