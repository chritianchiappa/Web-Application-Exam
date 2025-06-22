'use strict';

const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const {check, validationResult} = require('express-validator'); 

const passport = require('passport'); 
const LocalStrategy = require('passport-local'); 

const base32 = require('thirty-two');
const TotpStrategy = require('passport-totp').Strategy; 

const session = require('express-session'); 

const userDao = require('./user-dao'); 
const postDao = require('./post-dao');
const commentDao = require('./comment-dao');

const dayjs = require('dayjs');

//constraints
const ANSWER_DELAY = 100; // just kept it to see if the loading works
const PORT = 3001;
const TOTP_PERIOD = 30; // 30 = period of key validity
const SESSION_SECRET = 'rtx1d279asd89ruykb';
const FRONTEND_URL =  'http://localhost:5173';

// init Express
const app = new express();

// CORS configuration
const corsOptions = {
  origin: FRONTEND_URL,
  credentials: true,
};
app.use(cors(corsOptions));

// set-up the middlewares
app.use(morgan('dev'));
app.use(express.json()); 

/*** Set up Passport ***/
// configure passport to use local strategy
passport.use(new LocalStrategy(
  async (username, password, done) => {
    try {
      const user = await userDao.getUser(username, password);
      if (!user) {
        return done(null, false, { message: 'Invalid username or password' });
      }
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }
));

// serialize and deserialize user
passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await userDao.getUserById(id);
    done(null, user);
  } catch (err) {
    done(err);
  }
});

passport.use(new TotpStrategy(
  function (user, done) {
    return done(null, base32.decode(user.secret), TOTP_PERIOD);  
  })
);

// custom middleware: check if a given request is coming from an authenticated user
const isLoggedIn = (req, res, next) => {
  if(req.isAuthenticated()) return next();
  return res.status(401).json({error: 'Not authenticated'});
}

// set up the session
app.use(session({
  // by default, Passport uses a MemoryStore to keep track of the sessions
  secret: SESSION_SECRET, 
  resave: false,
  saveUninitialized: false
}));

// init passport and session
app.use(passport.initialize());
app.use(passport.session());

// retrieving user information from the session
function clientUserInfo(req) {
  const user=req.user;
	return {
    id: user.id, 
    username: user.username, 
    email: user.email, 
    isAdmin: user.secret? true: false, 
    isTotp: req.session.method === 'totp'
  };
}

// ----- POSTS API -----

// GET /api/posts
app.get('/api/posts', async (req, res, next) => {
  try {
    const posts = await postDao.listPosts();
    setTimeout(() => res.json(posts), ANSWER_DELAY);
  } catch (err) {
    return res.status(500).json({error: 'Failed to fetch posts'});
  }
});

// POST /api/posts
app.post('/api/posts', isLoggedIn, [
  check('title').isLength({ min: 1 }),
  check('text').isLength({ min: 1 }),
  check('maxComments').optional().isInt({ min: 0 }),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({error: 'Validation failed', details: errors.array()});
  }

  const post = {
    title: req.body.title,
    text: req.body.text,
    authorId: req.user.id,
    currentComments: req.body.currentComments,
    maxComments: req.body.maxComments ?? null,
    publicationTime: dayjs().format("YYYY-MM-DD HH:mm:ss"),
  };
  
  try {
    const newPostId = await postDao.addPost(post);
    setTimeout(() => res.status(201).json(newPostId), ANSWER_DELAY);
  } catch (err) {
    if (err.error) {
      return res.status(422).json({error: err.error});
    }
    return res.status(500).json({error: 'Database error while creating post'});
  }
});

// DELETE /api/posts/<id>
app.delete('/api/posts/:id', isLoggedIn, [
  check('id').isInt().withMessage('Invalid post ID')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const postId = req.params.id;
    const userId = req.user.id;
    const hasTotp = req.session.method === 'totp';
    
    const numRowChanges = await postDao.deletePost(postId, userId, hasTotp);
    
    if (numRowChanges === 0) {
      return res.status(404).json({error: 'Post not found or unauthorized'});
    }

    setTimeout(() => res.json({ deleted: numRowChanges }), ANSWER_DELAY);
  } catch (err) {
    return res.status(503).json({error: `Database error during the deletion of post ${req.params.id}`});
  }
});

// ----- COMMENTS API ----- 

// GET /api/posts/<id>/comments

app.get('/api/posts/:id/comments', async (req, res, next) => {
  try {
    const resultPost = await postDao.getPost(req.params.id);
    if (resultPost.error) {
      return res.status(404).json({error: resultPost.error});
    }

    const userId = req.isAuthenticated() ? req.user.id : null;
    const comments = await commentDao.listComments(req.params.id, userId);
    
    setTimeout(() => res.json(comments), ANSWER_DELAY);
  } catch (err) {
    return res.status(500).json({error: 'Failed to fetch comments'});
  }
});

// PUT /api/comments/<id>
app.put('/api/comments/:id', isLoggedIn, [
  check('id').isInt().withMessage('Invalid comment ID'),
  check('text').isString().isLength({ min: 1 }).withMessage('Comment text is required')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const commentId = req.params.id;
    const { text } = req.body;
    const userId = req.user.id;
    const hasTotp = req.session.method === 'totp';

    const result = await commentDao.updateCommentText(commentId, userId, text, hasTotp);
    
    if (result === 0) {
      return res.status(403).json({error: 'Unauthorized or comment not found'});
    }
    setTimeout(() => {res.json({ success: true }); }, ANSWER_DELAY);

  } catch (err) {
    return res.status(500).json({error: 'Database error during comment update'});
  }
});
// PUT /api/comments/<id>/like

app.put('/api/comments/:id/like', isLoggedIn, async (req, res, next) => {
  try {
    const commentId = req.params.id;
    const userId = req.user.id;
    const isInteresting = req.body.isInteresting;
    
    const result = await commentDao.likeComment(commentId, userId, isInteresting);
    
    if (result.error) {
      return res.status(404).json({error: result.error});
    }

    setTimeout(() => res.json(result), ANSWER_DELAY);
  } catch (err) {
    return res.status(500).json({error: 'Database error while updating comment like'});
  }
});

// DELETE /api/comments/<id>
app.delete('/api/comments/:id', isLoggedIn, [
  check('id').isInt().withMessage('Invalid comment ID'),
  check('postId').isInt().withMessage('Invalid post ID')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const commentId = req.params.id;
    const postId = req.query.postId;
    const userId = req.user.id;
    const hasTotp = req.session.method === 'totp';

    const result = await commentDao.deleteComment(commentId, postId, userId, hasTotp);
    
    if (result.deletedRows === 0) {
      return res.status(404).json({error: 'Comment not found or unauthorized'});
    }

    setTimeout(() => res.json(result), ANSWER_DELAY);
  } catch (err) {
    // Handle specific error types
    if (err.code === 'COMMENT_NOT_FOUND') {
      return res.status(404).json({error: 'Comment not found'});
    }
    if (err.code === 'UNAUTHORIZED') {
      return res.status(403).json({error: 'Unauthorized to delete this comment'});
    }
    
    // Generic database error
    return res.status(500).json({error: 'Internal server error'});
  }
});

// POST /api/comments

app.post('/api/comments', [
  check('text').isLength({ min: 1 }).withMessage('Comment text is required'),
  check('postId').isInt().withMessage('Invalid post ID')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const comment = {
      postId: req.body.postId,
      authorId: req.user ? req.user.id : null,
      text: req.body.text,
      publicationTime: dayjs().format("YYYY-MM-DD HH:mm:ss"),
    };

    const newCommentId = await commentDao.addComment(comment);
    setTimeout(() => res.status(201).json({ id: newCommentId }), ANSWER_DELAY);
  } catch (err) {
    if (err.error === 'Maximum number of comments reached for this post.') {
      return res.status(403).json({error: err.error});
    } else if (err.error === 'Post not found.') {
      return res.status(404).json({error: err.error});
    } else {
      return res.status(503).json({error: 'Database error while creating comment'});
    }
  }
});
// ----- USER API -----

// POST /api/sessions
app.post('/api/sessions', (req, res, next) => {
  passport.authenticate('local', (err, user, info) => {
    if (err) return res.status(500).json({error: 'Authentication error'});
    if (!user) {
      return res.status(401).json({error: 'Login failed'});
    }

    req.login(user, (err) => {
      if (err) return res.status(500).json({error: 'Login error'});
      return res.json(clientUserInfo(req));
    });
  })(req, res, next);
});

// POST /api/login-totp
app.post('/api/login-totp', isLoggedIn, (req, res, next) => {
  passport.authenticate('totp', (err, user, info) => {
    if (err) return res.status(500).json({error: 'TOTP authentication error'});
    if (!user) {
      return res.status(401).json({error: 'TOTP verification failed'});
    }

    req.session.method = 'totp';
    res.json({ otp: 'authorized' });
  })(req, res, next);
});

// DELETE /api/sessions/current
app.delete('/api/sessions/current', (req, res, next) => {
  req.logout((err) => {
    if (err) return res.status(500).json({error: 'Logout failed'});
    res.status(204).end();
  });
});

// GET /sessions/current
app.get('/api/sessions/current', (req, res, next) => {
  if (req.isAuthenticated()) {
    res.json(clientUserInfo(req));
  } else {
    return res.status(401).json({error: 'Unauthenticated user'});
  }
});

// activate the server
app.listen(PORT, (err) => {
  if (err)
    console.log(err);
  else 
    console.log(`Server listening at http://localhost:${PORT}`);
}); 
