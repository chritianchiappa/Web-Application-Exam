[![Review Assignment Due Date](https://classroom.github.com/assets/deadline-readme-button-22041afd0340ce965d47ae6ef1cefeee28c7c493a6346c4f15d667ab976d596c.svg)](https://classroom.github.com/a/6EO6Vzam)
# Exam #1: "Forum"
## Student: s338911 CHIAPPA CHRISTIAN 

## React Client Application Routes

- Route `/`: main page with the list of posts 
- Route `/add`: form for adding a new post
- Route `/posts/:postId/comments`: page showing the selected post, a form for adding a comment and the list of comments related to that post
- Route `/login`: shows login form to do normal authentication and eventually totp authentication (if admin)
- Route `/*`: Default route redirecting the user to the main page

## API Server

- GET `/api/posts`
  - Description: Get all the posts.
  - Request body: _None_
  - Response: `200 OK` (success) or `500 Internal Server Error` (generic error).
  - Response body: An array of objects, each describing a post.
- POST `/api/posts`
  - Description: Create a new post.
  - Request body: A post object.
  - Response: `201 Created` or `422 Unprocessable Entity` (Validation or logic error) or `500 Internal Server Error` (generic error).
  - Response body: id of the newly created post
- DELETE `/api/posts/<id>`
   - Description: Delete a post by id.
   - Request parameters: `id` (id of the post to delete).
   - Request body: _None_
   - Response: `200 OK` (success) or `422 Unprocessable Entity` (Validation error) or  `404 Not Found` (if the post is not found or deletion is unauthorized) or `503 Service Unavailable` (DB error).
   - Response body: `{"deleted": id}`

- GET `/api/posts/<id>/comments`
   - Description: Retrieve all comments for a specific post.
   - Request parameters: `id` (Post ID).
   - Request body: _None_
   - Response: `200 OK` (success) or `404 Not Found` (if the post is not found) or `500 Internal Server Error` (generic error).
   - Response body: An array of objects, each describing a comment.
- PUT `/api/comments/<id>`
   - Description: Update the text of a comment.
   - Request parameters: `id` (Comment ID).
   - Request body: `{"text": "Updated comment content"}`
   - Response: `200 OK` (success) or `422 Unprocessable Entity` (Validation error) or `403 Forbidden` (Anauthorized or comment not found) or `500 Internal Server Error` (generic error).
   - Response body: `{"success": true}`
- PUT `/api/comments/<id>/like`
   - Description: Mark a comment as interesting or not.
   - Request parameters: `id` (Comment ID).
   - Request body: `{"isInteresting": true/false}`
   - Response: `200 OK` (success) or `404 Not Found` (Comment not found) or `500 Internal Server Error` (generic error).
   - Response body: `{ "status": liked/unliked}`
- DELETE `/api/comments/<id>`
   - Description: Delete a comment.
   - Request parameters: `id` (Comment ID in URL), `postId` (post ID in query string).
   - Request body: _None_
   - Response: `200 OK` (success) or `422 Unprocessable Entity` (Validation error) or `404 Not Found` (Comment not found) or `403 Forbidden` (Anauthorized) or `500 Internal Server Error` (generic error).
   - Response body: `{ "deletedRows": 1, "currentComments: updated number of comment for the post" }`
- POST `/api/comments`
   - Description: Add a comment to a post.
   - Request parameters: _None_
   - Request body: An object with the information of the new comment.
   - Response: `201 Created` (success) or `422 Unprocessable Entity` (Validation error) or `403 Forbidden` (Maximum number of comments reached) or `404 Not Found` (Post not found) or `503 Service Anavailable` (DB error).
   - Response body: `{ "id": id of the newly created comment }`

  
- GET `api/sessions/current`
  - Description: Get the currently authenticated user's session info.
  - Request body: _None_ 
  - Response: `200 OK` (success) or `401 Unauthorized` (error).
  - Response body: An object with user information
- POST `api/sessions`
  - Description: Create a new session starting from given credentials.
  - Request body: An object with email and password
  - Response: `200 OK` (success) or `401 Unauthorized` (invalid credentials) or `500 Internal Server Error` (generic error).
  - Response body: An object with user information
- DELETE `api/sessions/current`
  - Description: Delete the current session.
  - Request body: _None_
  - Response: `204 No Content` (on success) or `500 Internal Server Error` (generic error).
  - Response body: _None_
- POST `api/login-totp`
  - Description: Verifies a TOTP code for an already-authenticated user.
  - Request body: code
  - Response:`200 OK` (success) or `401 Unauthorized` (invalid code) or `500 Internal Server Error` (generic error).
  - Response body: `{"otp": "authorized"}`

## Database Tables

- Table `users` contains: 
  - id {PRIMARY KEY,AUTOINCREMENT}
  - email {UNIQUE, NOT NULL}
  - username {UNIQUE, NOT NULL}
  - salt {UNIQUE, NOT NULL}
  - password_hash {NOT NULL}
  - totp_secret
- Table `comments` contains:
  - id {PRIMARY KEY,AUTOINCREMENT}
  - post_id {FOREIGN KEY (posts.id), NOT NULL, ON DELETE CASCADE}
  - author_id {FOREIGN KEY (users.id)}
  - text {NOT NULL}
  - timestamp {NOT NULL}
- Table `posts` contains:
  - id {PRIMARY KEY,AUTOINCREMENT}
  - title {UNIQUE, NOT NULL}
  - text {NOT NULL}
  - author_id {FOREIGN KEY (users.id), NOT NULL}
  - current_comments {NOT NULL}
  - max_comments
  - publication_time {NOT NULL}
- Table `comment_flags` contains:
  - comment_id {PRIMARY KEY, FOREIGN KEY (comments.id), NOT NULL, ON DELETE CASCADE}
  - user_id {PRIMARY KEY, FOREIGN KEY (users.id), NOT NULL}

The `comment_flags` table is used for traking the interesting/liked comments

<mark>For the user the email is the one used for authN while the username is the name displayed in the app</mark>

## Main React Components

- `LoginForm` (in `AuthComponent.jsx`): Shows the login form and handles the login checking the credentials
- `TotpForm` (in `AuthComponent.jsx`): Shows the totp form and handles the login with totp checking the totp code 
- `PostComponent` (in `PostComponent.jsx`): Shows the list of posts and handles the deletion of posts
- `CommentsComponent` (in `CommentsComponent.jsx`): Shows the list of comments and handles the deletion, creation and editing of comments
- `PostForm` (in `PostFormComponent.jsx`): Shows a form for adding a new post and handles the adding process

## Screenshot

![New Post](./img/newPost.png)
![Posts](./img/posts.png)
![Comments](./img/comments.png)

## Users Credentials

- fabio23@test.com, blue42!@
- mario10@test.com, $unSh1ne
- susanna02@test.com, P@ssw0rd
- giovanni99@test.com, 9*Star!z (admin)
- stefano07@test.com, admin#55 (admin)

