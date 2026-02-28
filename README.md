# Live Polling System

A real-time polling app where teachers can create polls and students can answer them live. Built for the Intervue.io SDE Intern assignment.

## Tech Stack

- **Frontend:** React + TypeScript (Vite), Tailwind CSS
- **Backend:** Node.js + Express + TypeScript
- **Real-time:** Socket.io
- **Database:** MongoDB (Mongoose)

## Features

- Teacher can create polls with multiple options and a configurable timer
- Students join by entering their name, see questions in real-time, and vote
- Live results update as students submit their votes
- Timer is synced with the server — if a student joins late they see the correct remaining time
- State recovery on page refresh (poll doesn't disappear)
- Duplicate vote prevention (in-memory + database level)
- Poll history stored in the database
- Chat between teacher and students
- Teacher can kick/remove students from the session

## How to Run

### Backend

```bash
cd server
npm install
```

Create a `.env` file in the server folder:

```
PORT=5000
MONGODB_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:5173
```

Then start:

```bash
npm run dev
```

### Frontend

```bash
cd client
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## How to Use

1. Go to `localhost:5173` and pick **Teacher** or **Student**
2. As a teacher, create a question with options and set a timer
3. Students will see the question pop up and can vote
4. Both teacher and students see live results as votes come in
5. Try refreshing mid-poll — it recovers the state automatically

## Folder Structure

```
client/src/
  components/     → UI components (Landing, Teacher, Student, Chat)
  hooks/          → useSocket, usePollTimer
  context/        → PollContext (global state)
  types/          → TypeScript interfaces

server/src/
  models/         → Mongoose schemas (Poll, Vote, Student)
  services/       → Business logic (PollService, VoteService, StudentService)
  controllers/    → REST API handlers
  socket/         → Socket.io event handlers
  routes/         → Express routes
  middleware/     → Error handling