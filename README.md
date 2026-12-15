# QuickChat

QuickChat is a full-stack, real-time one-to-one chat application. It has a React + Vite frontend and an Express + Socket.IO backend backed by MongoDB and Cloudinary.

## Project Overview

The repository contains two independent npm projects:

- `client/` — responsive React interface, authentication state, chat state, REST calls, and Socket.IO client
- `server/` — Express REST API, JWT authentication, MongoDB models, Cloudinary uploads, and Socket.IO server

The frontend communicates with the backend through:

- REST API requests using Axios
- JWT authentication through a custom `token` request header
- Socket.IO events authenticated with the same JWT

## Features

- Signup and login with bcrypt password hashing
- JWT-based authenticated REST requests and socket connections
- Persistent login using a token stored in browser local storage
- One-to-one text and image messaging
- Real-time message delivery
- Real-time typing indicators
- Online/offline indicators
- Unseen-message counters
- Read/seen status for sent messages
- Edit and delete sent text messages
- Emoji picker
- Desktop notification opt-in
- Search for users by full name
- Responsive chat layout for desktop and mobile
- Profile editing for name, bio, and profile image
- Shared media gallery for the selected conversation
- Automatic chat scrolling
- Toast feedback for success and errors

## Tech Stack

### Client

| Technology       | Purpose                                 |
| ---------------- | --------------------------------------- |
| React 19         | UI components and application state     |
| Vite 8           | Development server and production build |
| React Router 7   | Login, home, and profile routes         |
| Tailwind CSS 4   | Utility styling                         |
| Axios            | REST API requests                       |
| Socket.IO Client | Real-time events                        |
| Emoji Mart       | Emoji picker                            |
| React Hot Toast  | Notifications                           |

### Server

| Technology           | Purpose                              |
| -------------------- | ------------------------------------ |
| Node.js / ES modules | Runtime and module system            |
| Express 5            | REST API                             |
| MongoDB / Mongoose   | Users, messages, and presence data   |
| Socket.IO            | Real-time delivery and typing events |
| JSON Web Token       | Authentication                       |
| bcryptjs             | Password hashing                     |
| Cloudinary           | Profile and chat image storage       |
| dotenv               | Environment configuration            |
| CORS                 | Cross-origin API access              |

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- MongoDB database, either local or hosted
- Cloudinary account for image uploads
- Two terminal windows for local development

The client and server are separate npm projects. Install dependencies in both directories.

## Project Structure

```text
QuickChat/
├── client/
│   ├── context/
│   │   ├── AuthContext.jsx       # Authentication, socket, and online user state
│   │   └── ChatContext.jsx       # Users, messages, typing, and notifications
│   ├── public/
│   │   └── bgImage.svg
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── ChatContainer.jsx
│   │   │   ├── RightSidebar.jsx
│   │   │   └── Sidebar.jsx
│   │   ├── pages/
│   │   │   ├── HomePage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── ProfilePage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vercel.json
├── server/
│   ├── controllers/
│   │   ├── messageController.js
│   │   └── userController.js
│   ├── lib/
│   │   ├── cloudinary.js
│   │   ├── db.js
│   │   └── utils.js
│   ├── middleware/
│   │   └── auth.js
│   ├── models/
│   │   ├── Messages.js
│   │   ├── Presence.js
│   │   └── User.js
│   ├── routes/
│   │   ├── messageRoutes.js
│   │   └── userRoutes.js
│   ├── package.json
│   ├── server.js
│   └── vercel.json
└── README.md
```

## Installation

Clone the repository and install both projects:

```bash
git clone https://github.com/mohit-capsitech/QuickChat.git
cd QuickChat

cd client
npm install

cd ../server
npm install
```

## Environment Variables

Create `server/.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/quickchat
JWT_SECRET=replace_with_a_long_random_secret
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
PORT=5000
NODE_ENV=development
```

Create `client/.env`:

```env
VITE_BACKEND_URL=http://localhost:5000
```

### Variable Reference

| Variable                | Required    | Used by | Description                                                          |
| ----------------------- | ----------- | ------- | -------------------------------------------------------------------- |
| `MONGODB_URI`           | Yes         | Server  | MongoDB connection string                                            |
| `JWT_SECRET`            | Yes         | Server  | Secret used to sign and verify JWTs                                  |
| `CLOUDINARY_CLOUD_NAME` | For uploads | Server  | Cloudinary cloud name                                                |
| `CLOUDINARY_API_KEY`    | For uploads | Server  | Cloudinary API key                                                   |
| `CLOUDINARY_API_SECRET` | For uploads | Server  | Cloudinary API secret                                                |
| `PORT`                  | No          | Server  | Local server port; defaults to `5000`                                |
| `NODE_ENV`              | No          | Server  | When set to `production`, the server does not call `server.listen()` |
| `VITE_BACKEND_URL`      | Yes         | Client  | Full URL of the backend, with no trailing slash                      |

Do not commit `.env` files or credentials.

## Run Locally

Start the backend from the repository root:

```bash
cd server
npm run server
```

`npm run server` uses Nodemon. The server listens on `http://localhost:5000` unless `PORT` is changed.

In a second terminal, start the frontend:

```bash
cd client
npm run dev
```

Vite normally serves the application at `http://localhost:5173`. Open that URL and create an account or log in.

Useful local URLs:

- Frontend: `http://localhost:5173`
- API root: `http://localhost:5000/`
- Server status: `http://localhost:5000/api/status`

## Available Commands

### Client

| Command           | Description                                |
| ----------------- | ------------------------------------------ |
| `npm run dev`     | Start the Vite development server          |
| `npm run build`   | Create a production build in `client/dist` |
| `npm run preview` | Preview the production build               |
| `npm run lint`    | Run Oxlint                                 |

### Server

| Command          | Description                    |
| ---------------- | ------------------------------ |
| `npm run server` | Start `server.js` with Nodemon |
| `npm start`      | Start `server.js` with Node.js |

## Application Routes

The client uses browser routes:

| Route      | Access                | Page            |
| ---------- | --------------------- | --------------- |
| `/login`   | Unauthenticated users | Login or signup |
| `/`        | Authenticated users   | Chat home       |
| `/profile` | Authenticated users   | Edit profile    |

Unauthenticated users are redirected to `/login`. Authenticated users visiting `/login` are redirected to `/`.

## REST API

All protected routes expect the JWT in the `token` request header.

### Authentication

| Method | Endpoint                   | Protected | Purpose                                        |
| ------ | -------------------------- | --------- | ---------------------------------------------- |
| `POST` | `/api/auth/signup`         | No        | Create an account and return a JWT             |
| `POST` | `/api/auth/login`          | No        | Authenticate and return a JWT                  |
| `GET`  | `/api/auth/check`          | Yes       | Validate the token and return the current user |
| `PUT`  | `/api/auth/update-profile` | Yes       | Update name, bio, and optional profile image   |
| `GET`  | `/api/auth/online-users`   | Yes       | Return recently active user IDs                |

### Messages

| Method   | Endpoint                   | Protected | Purpose                                                          |
| -------- | -------------------------- | --------- | ---------------------------------------------------------------- |
| `GET`    | `/api/messages/users`      | Yes       | Get users, unseen counts, and latest-message timestamps          |
| `GET`    | `/api/messages/:id`        | Yes       | Get the conversation with a user and mark incoming messages seen |
| `POST`   | `/api/messages/send/:id`   | Yes       | Send text or an image to a user                                  |
| `PUT`    | `/api/messages/edit/:id`   | Yes       | Edit a sent text message                                         |
| `DELETE` | `/api/messages/delete/:id` | Yes       | Delete a sent message                                            |
| `PUT`    | `/api/messages/mark/:id`   | Yes       | Mark one incoming message seen                                   |

### Server

| Method | Endpoint      | Purpose                                  |
| ------ | ------------- | ---------------------------------------- |
| `GET`  | `/`           | Return the QuickChat API welcome message |
| `GET`  | `/api/status` | Return a server-live response            |

## Socket.IO Events

The socket connection uses the JWT as `handshake.auth.token`.

### Client to server

| Event    | Payload                    | Purpose                                 |
| -------- | -------------------------- | --------------------------------------- |
| `typing` | `{ receiverId, isTyping }` | Notify a user that the sender is typing |

### Server to client

| Event            | Payload                  | Purpose                     |
| ---------------- | ------------------------ | --------------------------- |
| `getOnlineUsers` | Array of user IDs        | Update online-user presence |
| `newMessage`     | Message document         | Deliver a new message       |
| `messageUpdated` | Message document         | Update an edited message    |
| `messageDeleted` | Message identity         | Remove a deleted message    |
| `messageSeen`    | `{ _id }`                | Mark a sent message as seen |
| `typing`         | `{ senderId, isTyping }` | Update typing status        |

The server tracks every active socket per user, so multiple tabs or devices can remain connected for the same account.

## Data Behavior

- Passwords are stored as bcrypt hashes.
- JWTs are created by `server/lib/utils.js`.
- The client stores the JWT in `localStorage` under `token`.
- Messages contain sender, receiver, optional text, optional image URL, seen status, and timestamps.
- Seen messages receive a MongoDB TTL `deleteAt` timestamp one minute after they are marked seen.
- Profile and chat images are uploaded to Cloudinary in the `ChatApp` folder.
- User, message, and presence schemas are defined in `server/models`.

## Deployment

Both directories contain a `vercel.json`.

### Frontend

1. Import `client/` as a Vercel project.
2. Set `VITE_BACKEND_URL` to the deployed backend URL.
3. Use `npm run build` as the build command.
4. Use `dist` as the output directory.

### Backend

1. Import `server/` as a Vercel project.
2. Add `MONGODB_URI`, `JWT_SECRET`, and the Cloudinary variables.
3. Set `NODE_ENV=production`.
4. Deploy the project.

The backend entry point is `server.js`, and `server/vercel.json` routes requests to it. In production, `server.js` exports the HTTP server instead of calling `server.listen()`, which is the expected pattern for the Vercel Node runtime.

After changing `VITE_BACKEND_URL`, rebuild and redeploy the frontend.

## Troubleshooting

### Frontend cannot reach the backend

- Confirm `VITE_BACKEND_URL` is the complete backend URL.
- Remove a trailing slash from `VITE_BACKEND_URL`.
- Restart Vite after changing the client `.env`.
- Confirm the backend is running and `/api/status` responds.

### MongoDB connection fails

- Verify `MONGODB_URI`.
- For MongoDB Atlas, allow the server's IP address and verify database credentials.
- Confirm that the database host is reachable from the server environment.

### Image upload fails

- Confirm all three Cloudinary variables are set.
- Verify that the Cloudinary credentials are valid.
- Check that the selected file is a PNG or JPEG image.

### Socket connection is rejected

- Log out and log back in to issue a fresh JWT.
- Confirm `JWT_SECRET` is identical across server processes.
- Clear the browser's `token` value if it contains an expired JWT.

### Login or protected request fails

- Confirm the server's `JWT_SECRET` is set.
- Check that the client is sending requests to the correct backend.
- Clear browser local storage and log in again if the saved token is stale.

## Security Notes

- Keep `JWT_SECRET` and Cloudinary credentials private.
- Use a strong, random `JWT_SECRET`.
- Use HTTPS for production frontend and backend URLs.
- The current CORS configuration allows any origin, so restrict it for a production deployment if the API should be private.
- The current API authentication uses a custom `token` header rather than an Authorization bearer header.
