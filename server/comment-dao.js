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

exports.listComments = (postId, userId) => {
  return new Promise((resolve, reject) => {
    let sql = `
      SELECT c.id, c.post_id AS postId, c.author_id AS authorId,
             COALESCE(u.username, 'Anonymous') AS authorUsername,
             c.text, c.timestamp,
             COUNT(cf.user_id) AS likes,
             EXISTS(
               SELECT 1 FROM comment_flags cf2
               WHERE cf2.comment_id = c.id AND cf2.user_id = ?
             ) AS isInteresting
      FROM comments c
      LEFT JOIN users u ON c.author_id = u.id
      LEFT JOIN comment_flags cf ON cf.comment_id = c.id
      WHERE c.post_id = ?`;

    const params = [userId ?? -1, postId];

    // If userId is null (anonymous), show only anonymous comments
    if (userId == null) {
      sql += ` AND c.author_id IS NULL`;
    }

    sql += ` GROUP BY c.id`;

    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }

      const comments = rows.map((e) => ({
        id: e.id,
        postId: e.postId,
        authorId: e.authorId,
        author: e.authorUsername,
        text: e.text,
        publicationTime: dayjs(e.timestamp),
        likes: e.likes,
        isInteresting: !!e.isInteresting
      }));

      resolve(comments);
    });
  });
};


// like comment
exports.likeComment = (commentId, userId, isLiking) => {
  return new Promise((resolve, reject) => {
    if (isLiking) {
      const sql = 'INSERT OR IGNORE INTO comment_flags (comment_id, user_id) VALUES (?, ?)';
      db.run(sql, [commentId, userId], (err) => {
        if (err) return reject(err);
        resolve({ status: 'liked' });
      });
    } else {
      const sql = 'DELETE FROM comment_flags WHERE comment_id = ? AND user_id = ?';
      db.run(sql, [commentId, userId], (err) => {
        if (err) return reject(err);
        resolve({ status: 'unliked' });
      });
    }
  });
};

// add comment
exports.addComment = (comment) => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');

      // Step 1: Check maxComments
      const getPostSql = `SELECT current_comments, max_comments FROM posts WHERE id = ?`;
      db.get(getPostSql, [comment.postId], (err, post) => {
        if (err) {
          db.run('ROLLBACK');
          reject(err);
          return;
        }

        if (!post) {
          db.run('ROLLBACK');
          reject({ error: 'Post not found' });
          return;
        }

        if (comment.authorId && post.max_comments !== null && post.current_comments >= post.max_comments) {
          db.run('ROLLBACK');
          reject({ error: 'Maximum number of comments reached for this post.' });
          return;
        }

        // Step 2: Insert comment
        const insertCommentSql = `
          INSERT INTO comments (post_id, author_id, text, timestamp)
          VALUES (?, ?, ?, ?)`;

        db.run(insertCommentSql, [comment.postId, comment.authorId, comment.text, comment.publicationTime], function(err) {
          if (err) {
            db.run('ROLLBACK');
            reject(err);
            return;
          }

          const commentId = this.lastID;

          // Step 3: Update current_comments if not anonymous
          if (comment.authorId) {
            const updatePostSql = `
              UPDATE posts SET current_comments = current_comments + 1 WHERE id = ?`;

            db.run(updatePostSql, [comment.postId], function(err) {
              if (err) {
                db.run('ROLLBACK');
                reject(err);
              } else {
                db.run('COMMIT', (err) => {
                  if (err) reject(err);
                  else resolve(commentId);
                });
              }
            });
          } else {
            db.run('COMMIT', (err) => {
              if (err) reject(err);
              else resolve(commentId);
            });
          }
        });
      });
    });
  });
};


// delete comment
exports.deleteComment = (commentId, postId, userId, canDeleteAny) => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      db.run('BEGIN TRANSACTION');

      // Step 1: Check if the comment author is anonymous
      db.get(`SELECT author_id FROM comments WHERE id = ?`, [commentId], (err, row) => {
        if (err) {
          db.run('ROLLBACK');
          return reject(err);
        }
        if (!row) {
          db.run('ROLLBACK');
          const error = new Error("Comment not found");
          error.code = 'COMMENT_NOT_FOUND';
          return reject(error);
        }

        const isAnonymous = row.author_id === null;

        // Step 2: Delete the comment
        const deleteSql = canDeleteAny
          ? `DELETE FROM comments WHERE id = ?`
          : `DELETE FROM comments WHERE id = ? AND author_id = ?`;
        const deleteParams = canDeleteAny ? [commentId] : [commentId, userId];

        db.run(deleteSql, deleteParams, function (err) {
          if (err || this.changes === 0) {
            db.run('ROLLBACK');
            const error = new Error("Unauthorized to delete this comment");
            error.code = 'UNAUTHORIZED';
            return reject(error);
          }

          // Step 3: Update post comment count only if NOT anonymous comment
          if (!isAnonymous) {
            const updatePostSql = `
              UPDATE posts 
              SET current_comments = CASE 
                WHEN current_comments > 0 THEN current_comments - 1 
                ELSE 0 
              END 
              WHERE id = ?`;

            db.run(updatePostSql, [postId], function (err) {
              if (err) {
                db.run('ROLLBACK');
                return reject(err);
              }

              // Step 4: Get updated current_comments count
              db.get(`SELECT current_comments FROM posts WHERE id = ?`, [postId], (err, postRow) => {
                if (err) {
                  db.run('ROLLBACK');
                  return reject(err);
                }

                db.run('COMMIT', (err) => {
                  if (err) return reject(err);
                  // Return object with delete changes and current comment count
                  resolve({
                    deletedRows: this.changes, 
                    currentComments: postRow ? postRow.current_comments : 0
                  });
                });
              });
            });
          } else {
            // For anonymous comment, skip updating count but still return current count
            db.get(`SELECT current_comments FROM posts WHERE id = ?`, [postId], (err, postRow) => {
              if (err) {
                db.run('ROLLBACK');
                return reject(err);
              }
              db.run('COMMIT', (err) => {
                if (err) return reject(err);
                resolve({
                  deletedRows: this.changes,
                  currentComments: postRow ? postRow.current_comments : 0
                });
              });
            });
          }
        });
      });
    });
  });
};


// edit comment
exports.updateCommentText = (commentId, userId, newText, canEditAny) => {
  return new Promise((resolve, reject) => {
    let sql, params;
    if (canEditAny) {
      sql = `UPDATE comments SET text = ? WHERE id = ?`;
      params = [newText, commentId];
    } else {
      sql = `UPDATE comments SET text = ? WHERE id = ? AND author_id = ?`;
      params = [newText, commentId, userId];
    }

    db.run(sql, params, function (err) {
      if (err) {
        reject(err);
      } else {
        resolve(this.changes); // 1 if updated, 0 if not allowed
      }
    });
  });
};