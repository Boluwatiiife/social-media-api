# Social Media API

A fully featured RESTful social media API built with **Node.js**, **Express.js**, and **MongoDB**. Users can create posts, follow other users, like and comment on posts, and view a personalised feed. Both authenticated and unauthenticated users can access public content.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Variables](#environment-variables)
  - [Running the Server](#running-the-server)
- [Authentication](#authentication)
- [API Endpoints](#api-endpoints)
  - [Auth](#auth)
  - [Posts](#posts)
  - [Users](#users)
  - [Follows](#follows)
  - [Likes](#likes)
  - [Comments](#comments)
- [Request & Response Examples](#request--response-examples)
- [Pagination, Filtering & Search](#pagination-filtering--search)
- [Running Tests](#running-tests)
- [Error Handling](#error-handling)

---

## Features

- User registration and login with **JWT authentication** (token expires in 1 hour)
- Create, edit, publish, and delete posts
- Posts have two states: **draft** and **published**
- Public access to all published posts — no login required
- Search posts by **title**, **author**, or **tags**
- Order posts by **like count**, **comment count**, or **timestamp**
- Paginated post listings (default 20 per page)
- Follow and unfollow other users
- View followers and following lists
- Like and unlike published posts
- Comment on published posts
- `like_count` and `comment_count` stay in sync automatically
- Single post response includes **author info** and **comments**
- Full test suite covering all endpoints

---

## Tech Stack

| Layer            | Technology                               |
| ---------------- | ---------------------------------------- |
| Runtime          | Node.js                                  |
| Framework        | Express.js                               |
| Database         | MongoDB                                  |
| ODM              | Mongoose                                 |
| Authentication   | JSON Web Tokens (jsonwebtoken)           |
| Password Hashing | bcryptjs                                 |
| Validation       | express-validator                        |
| Testing          | Jest + Supertest + mongodb-memory-server |
| Dev Server       | Nodemon                                  |

---

## Project Structure

```
social-media-api/
├── src/
│   ├── config/
│   │   └── db.js                  # MongoDB connection
│   ├── models/
│   │   ├── User.js                # User schema
│   │   ├── Post.js                # Post schema
│   │   ├── Follow.js              # Follow relationship schema
│   │   ├── Like.js                # Like schema
│   │   └── Comment.js             # Comment schema
│   ├── routes/
│   │   ├── authRoutes.js          # /api/auth
│   │   ├── postRoutes.js          # /api/posts
│   │   └── userRoutes.js          # /api/users
│   ├── controllers/
│   │   ├── authController.js      # Signup, login
│   │   ├── postController.js      # Post CRUD + my posts
│   │   ├── followController.js    # Follow, unfollow, lists
│   │   ├── likeController.js      # Like, unlike
│   │   └── commentController.js   # Add, list, delete comments
│   ├── middlewares/
│   │   ├── auth.js                # JWT protect + optionalAuth
│   │   └── errorHandler.js        # Global error handler
│   └── utils/
│       ├── apiResponse.js         # Consistent response helpers
│       ├── validators.js          # express-validator rule sets
│       └── validate.js            # Validation error middleware
├── tests/
│   ├── setup.js                   # In-memory DB setup
│   ├── helpers.js                 # Shared test utilities
│   ├── auth.test.js               # Auth endpoint tests
│   ├── posts.test.js              # Post endpoint tests
│   ├── follows.test.js            # Follow endpoint tests
│   ├── likes.test.js              # Like endpoint tests
│   └── comments.test.js           # Comment endpoint tests
├── app.js                         # Express app setup
├── server.js                      # HTTP server entry point
├── jest.config.js                 # Jest configuration
├── .env                           # Environment variables (not committed)
├── .env.test                      # Test environment variables
├── .gitignore
└── package.json
```

---

## Getting Started

### Prerequisites

Ensure you have the following installed:

- [Node.js](https://nodejs.org/) v16 or higher
- [MongoDB](https://www.mongodb.com/) running locally, or a [MongoDB Atlas](https://www.mongodb.com/atlas) connection string

### Installation

1. Clone the repository:

```bash
git clone https://github.com/Boluwatiiife/social-media-api.git
cd social-media-api
```

2. Install dependencies:

```bash
npm install
```

### Environment Variables

Create a `.env` file in the root of the project:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/social-media-api
JWT_SECRET=your_super_secret_key_change_this
JWT_EXPIRES_IN=1h
NODE_ENV=development
```

Create a `.env.test` file for the test environment:

```env
JWT_SECRET=test_secret_key
JWT_EXPIRES_IN=1h
NODE_ENV=test
```

> **Important:** Never commit your `.env` file. It is already included in `.gitignore`.

### Running the Server

**Development** (with auto-restart):

```bash
npm run dev
```

**Production:**

```bash
npm start
```

The server will start on `http://localhost:5000`.

You can verify it is running by visiting:

```
GET http://localhost:5000/
```

Expected response:

```json
{
  "success": true,
  "message": "Social Media API is running"
}
```

---

## Authentication

This API uses **JWT Bearer Token** authentication. Tokens expire after **1 hour**.

After signing up or logging in, include the token in the `Authorization` header of every protected request:

```
Authorization: Bearer <your_token>
```

There are two levels of access:

- **Public** — no token required
- **Private** — valid token required
- **Owner only** — valid token required and the requesting user must own the resource

---

## API Endpoints

### Auth

| Method | Endpoint           | Access | Description               |
| ------ | ------------------ | ------ | ------------------------- |
| POST   | `/api/auth/signup` | Public | Register a new user       |
| POST   | `/api/auth/login`  | Public | Login and receive a token |

### Posts

| Method | Endpoint                 | Access  | Description                                                |
| ------ | ------------------------ | ------- | ---------------------------------------------------------- |
| GET    | `/api/posts`             | Public  | Get all published posts (paginated, searchable, orderable) |
| GET    | `/api/posts/:id`         | Public  | Get a single published post with author and comments       |
| POST   | `/api/posts`             | Private | Create a new post (starts as draft)                        |
| PATCH  | `/api/posts/:id`         | Owner   | Edit a post (draft or published)                           |
| PATCH  | `/api/posts/:id/publish` | Owner   | Publish a draft post                                       |
| DELETE | `/api/posts/:id`         | Owner   | Delete a post (draft or published)                         |

### Users

| Method | Endpoint              | Access  | Description                                                |
| ------ | --------------------- | ------- | ---------------------------------------------------------- |
| GET    | `/api/users/me/posts` | Private | Get the logged-in user's own posts (paginated, filterable) |

### Follows

| Method | Endpoint                   | Access  | Description                   |
| ------ | -------------------------- | ------- | ----------------------------- |
| POST   | `/api/users/:id/follow`    | Private | Follow a user                 |
| DELETE | `/api/users/:id/follow`    | Private | Unfollow a user               |
| GET    | `/api/users/:id/followers` | Private | Get a user's followers        |
| GET    | `/api/users/:id/following` | Private | Get users that a user follows |

### Likes

| Method | Endpoint              | Access  | Description             |
| ------ | --------------------- | ------- | ----------------------- |
| POST   | `/api/posts/:id/like` | Private | Like a published post   |
| DELETE | `/api/posts/:id/like` | Private | Unlike a published post |

### Comments

| Method | Endpoint                             | Access  | Description                          |
| ------ | ------------------------------------ | ------- | ------------------------------------ |
| POST   | `/api/posts/:id/comments`            | Private | Add a comment to a published post    |
| GET    | `/api/posts/:id/comments`            | Public  | Get all comments on a published post |
| DELETE | `/api/posts/:id/comments/:commentId` | Owner   | Delete your own comment              |

---

## Request & Response Examples

### Register a user

**Request:**

```
POST /api/auth/signup
Content-Type: application/json
```

```json
{
  "first_name": "John",
  "last_name": "Doe",
  "username": "johndoe",
  "email": "john@example.com",
  "password": "password123",
  "bio": "Just a developer."
}
```

**Response `201`:**

```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "64abc123...",
      "first_name": "John",
      "last_name": "Doe",
      "username": "johndoe",
      "email": "john@example.com"
    }
  }
}
```

---

### Create a post

**Request:**

```
POST /api/posts
Authorization: Bearer <token>
Content-Type: application/json
```

```json
{
  "title": "My First Post",
  "content": "This is the content of my first post.",
  "tags": ["nodejs", "mongodb"]
}
```

**Response `201`:**

```json
{
  "success": true,
  "message": "Post created successfully",
  "data": {
    "post": {
      "_id": "64def456...",
      "title": "My First Post",
      "content": "This is the content of my first post.",
      "author": "64abc123...",
      "tags": ["nodejs", "mongodb"],
      "state": "draft",
      "like_count": 0,
      "comment_count": 0,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

---

### Get a single published post

**Request:**

```
GET /api/posts/64def456...
```

**Response `200`:**

```json
{
  "success": true,
  "message": "Post fetched successfully",
  "data": {
    "post": {
      "_id": "64def456...",
      "title": "My First Post",
      "content": "This is the content of my first post.",
      "author": {
        "_id": "64abc123...",
        "first_name": "John",
        "last_name": "Doe",
        "username": "johndoe",
        "email": "john@example.com",
        "bio": "Just a developer."
      },
      "tags": ["nodejs", "mongodb"],
      "state": "published",
      "like_count": 3,
      "comment_count": 1,
      "createdAt": "2024-01-01T00:00:00.000Z"
    },
    "comments": [
      {
        "_id": "64ghi789...",
        "content": "Great post!",
        "author": {
          "username": "janedoe",
          "first_name": "Jane",
          "last_name": "Doe"
        },
        "createdAt": "2024-01-02T00:00:00.000Z"
      }
    ]
  }
}
```

---

### Error response format

All errors follow the same structure:

```json
{
  "success": false,
  "message": "Error description here",
  "errors": ["Optional array of validation messages"]
}
```

---

## Pagination, Filtering & Search

### GET /api/posts — query parameters

| Parameter | Type   | Description                                            | Example                |
| --------- | ------ | ------------------------------------------------------ | ---------------------- |
| `page`    | number | Page number (default: 1)                               | `?page=2`              |
| `limit`   | number | Results per page (default: 20)                         | `?limit=10`            |
| `search`  | string | Search by title or tags                                | `?search=nodejs`       |
| `author`  | string | Filter by author username                              | `?author=johndoe`      |
| `tags`    | string | Filter by tags (comma-separated)                       | `?tags=nodejs,mongodb` |
| `orderBy` | string | Order by `like_count`, `comment_count`, or `timestamp` | `?orderBy=like_count`  |

**Example:**

```
GET /api/posts?page=1&limit=10&search=nodejs&orderBy=like_count
```

---

### GET /api/users/me/posts — query parameters

| Parameter | Type   | Description                      | Example        |
| --------- | ------ | -------------------------------- | -------------- |
| `page`    | number | Page number (default: 1)         | `?page=1`      |
| `limit`   | number | Results per page (default: 20)   | `?limit=5`     |
| `state`   | string | Filter by `draft` or `published` | `?state=draft` |

---

### Pagination response shape

Every paginated endpoint returns a `pagination` object:

```json
{
  "pagination": {
    "total": 45,
    "page": 1,
    "limit": 20,
    "pages": 3
  }
}
```

---

## Running Tests

Tests use **Jest** and **Supertest** against an **in-memory MongoDB** instance — your real database is never touched.

```bash
npm test
```

Test files and what they cover:

| File               | Coverage                                                                                        |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| `auth.test.js`     | Signup, login, validation, duplicates                                                           |
| `posts.test.js`    | Create, publish, edit, delete, list, search, paginate, filter, ownership                        |
| `follows.test.js`  | Follow, unfollow, self-follow prevention, duplicate follow prevention, follower/following lists |
| `likes.test.js`    | Like, unlike, duplicate like prevention                                                         |
| `comments.test.js` | Add comment, list comments, delete comment, count sync, auth enforcement                        |

---

## Error Handling

The API handles errors consistently across all endpoints:

| Status Code | Meaning                                                       |
| ----------- | ------------------------------------------------------------- |
| 200         | Success                                                       |
| 201         | Resource created                                              |
| 400         | Bad request / validation error                                |
| 401         | Unauthorised — missing or invalid token                       |
| 403         | Forbidden — authenticated but not the owner                   |
| 404         | Resource not found                                            |
| 409         | Conflict — duplicate resource (email, username, follow, like) |
| 500         | Internal server error                                         |
