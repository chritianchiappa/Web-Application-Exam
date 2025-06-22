'use strict';

const sqlite = require('sqlite3');
const dayjs = require('dayjs');

// open the database
const db = new sqlite.Database('forum.db', (err) => {
  if(err) throw err;
});

//This is to enable foreign key enforcement
db.serialize(() => {
  db.run('PRAGMA foreign_keys = ON');
});
db.get('PRAGMA foreign_keys', (err, row) => {
  if (err) throw err;
  console.log('Foreign key enforcement is', row.foreign_keys ? 'ON' : 'OFF');
});

// get all posts
exports.listPosts = () => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT posts.id,title,text,current_comments AS commentsCount,max_comments AS maxComments,publication_time AS publicationTime,username,users.id AS authorId FROM posts JOIN users ON posts.author_id = users.id';
    db.all(sql, [], (err, rows) => {
      if (err) {
        reject(err);
        return;
      }
      const posts = rows.map((e) => ({ id: e.id, title:e.title,text: e.text, commentsCount: e.commentsCount, maxComments: e.maxComments, publicationTime: dayjs(e.publicationTime), authorId: e.authorId,author: e.username }));
      resolve(posts);
    });
  });
};

// add post
exports.addPost = (post) => {
  return new Promise((resolve, reject) => {
    const sql = 'INSERT INTO posts (title, text,author_id, current_comments, max_comments, publication_time) VALUES (?, ?, ?, ?, ?, ?)';
    const params = [post.title, post.text, post.authorId,post.currentComments, post.maxComments, post.publicationTime];
    db.run(sql, params, function (err) {
      if (err) {
        if (err.code === 'SQLITE_CONSTRAINT') {
          reject({ error: 'A post with this title already exists.' });
        } else {
          reject({ error: 'Database error during post creation.' });
        }
        return;
      }
      resolve(this.lastID);
    });
  });
};

// delete post
exports.deletePost = (postId, userId, canDeleteAnyPost) => {
  return new Promise((resolve, reject) => {
    let sql;
    let params;

    if (canDeleteAnyPost) {
      // Admin with TOTP can delete any post
      sql = 'DELETE FROM posts WHERE id = ?';
      params = [postId];
    } else {
      // Regular user can only delete their own posts
      sql = 'DELETE FROM posts WHERE id = ? AND author_id = ?';
      params = [postId, userId];
    }
    db.run(sql, params, function (err) {
      if (err) {
        reject(err);
        return;
      } else
        resolve(this.changes);  // return the number of affected rows
    });
  });
}

// get the post identified by {postId}
exports.getPost = (postId) => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM posts WHERE id = ?';
    db.get(sql, [postId], (err, row) => {
      if (err) {
        reject(err);
        return;
      }
      if (row == undefined) {
        resolve({error: 'Post not found.'});
      } else {
        resolve(row);
      }
    });
  });
};