import dayjs from 'dayjs';

const URL = 'http://localhost:3001/api';

// -------- UTILS --------
async function apiFetch(path, options = {}) {
  const headers = { ...options.headers };
  let body = options.body;

  // If body is a plain object, stringify it and set Content-Type
  if (body && typeof body === 'object' && !(body instanceof FormData)) {
    body = JSON.stringify(body);
    headers['Content-Type'] = 'application/json';
  }

  const requestOptions = {
    ...options,
    credentials: 'include',
    headers,
    body
  };

  try {
    const response = await fetch(`${URL}${path}`, requestOptions);

    const result = await response.json().catch(() => {
      throw { error: 'Cannot parse server response.' };
    });

    if (!response.ok) throw result;

    return result;
  } catch (err) {
    if (!err?.error) throw { error: 'Cannot communicate with the server.' };
    throw err;
  }
}
// -------- POSTS --------

// call  GET /api/posts
async function getAllPosts() {
  const posts = await apiFetch(`/posts`);
    return posts.map(p => ({
      id: p.id,
      title: p.title,
      text: p.text,
      author: p.author,
      authorId: p.authorId,
      maxComments: p.maxComments,
      commentsCount: p.commentsCount,
      publicationTime: dayjs(p.publicationTime),
    }));
}

// call  POST /api/posts
async function addPost(post) {
  return apiFetch('/posts', {
    method: 'POST',
    body: post,
  });
}

//call DELETE /api/posts
async function deletePost(id) {
  return apiFetch(`/posts/${id}`, {
    method: 'DELETE'
  });
}

// -------- COMMENTS --------

//call  POST /api/comments
async function addComment(comment) {
  return apiFetch('/comments', {
    method: 'POST',
    body: comment,
  });
}

//call DELETE /api/comments/<id>?postId=POST_ID
async function deleteComment(id, postId) {
  return apiFetch(`/comments/${id}?postId=${postId}`, {
    method: 'DELETE'
  });
}

//call PUT /api/comments/<id>
async function editComment(commentId, newText) {
  return apiFetch(`/comments/${commentId}`, {
    method: 'PUT',
    body: { text: newText }
  });
}

//call  GET /api/posts/<id>/comments
async function getCommentsByPostId(postId) {
  const comments = await apiFetch(`/posts/${postId}/comments`);
  return comments.map((e) => ({
    id: e.id,
    postId: e.postId,
    authorId: e.authorId,
    author: e.author,
    text: e.text,
    publicationTime: dayjs(e.publicationTime),
    likes: e.likes,
    isInteresting: e.isInteresting,
    status: 'published'
  }));
}

//call PUT /api/comments/<id>/like
async function likeComment(commentId, isInteresting) {
  return apiFetch(`/comments/${commentId}/like`, {
    method: 'PUT',
    body: { isInteresting }
  });
}

// -------- AUTH --------

//call  POST /api/sessions
async function logIn(credentials) {
  return apiFetch('/sessions', {
    method: 'POST',
    body: credentials
  });
}

//call  DELETE /api/sessions/current
async function logOut() {
  return apiFetch('/sessions/current', {
    method: 'DELETE'
  });
}

//call  GET /api/sessions/current
async function getUserInfo() {
  return apiFetch('/sessions/current');
}

//call  POST /api/login-totp
async function totpVerify(code) {
  return apiFetch('/login-totp', {
    method: 'POST',
    body: { code }
  });
}

// -------- EXPORT --------

const API = {
  getAllPosts, getCommentsByPostId,addPost, deletePost,
  addComment, deleteComment, editComment,likeComment,
  logIn, logOut, getUserInfo, totpVerify
};

export default API;