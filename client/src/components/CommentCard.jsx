import { useState } from 'react';
import { Card, Button, Badge, Form, Spinner } from 'react-bootstrap';

function CommentCard({
  comment,
  user,
  isLogged,
  canModerate,
  editingCommentId,
  editText,
  setEditText,
  isUpdating,
  likingComments,
  startEditComment,
  cancelEditComment,
  handleUpdateComment,
  confirmDeleteComment,
  handleLikeComment
}) {
  const isEditing = editingCommentId === comment.id;

  const canEditOrDelete = canModerate || (isLogged && user?.id === comment.authorId);

  const getCommentStyle = () => {
    switch(comment.status) {
      case 'deleting':
        return { opacity: 0.5, border: '1px solid #dc3545' };
      case 'adding':
        return { opacity: 0.7, border: '1px solid #28a745' };
      case 'updating':
        return { opacity: 0.7, border: '1px solid #ffc107' };
      default:
        return {};
    }
  };

  return (
    <Card 
      className={`mb-3 shadow-sm ${comment.status === 'deleting' ? 'border-danger' : ''} ${comment.status === 'adding' ? 'border-success' : ''} ${comment.status === 'updating' ? 'border-warning' : ''}`}
      style={getCommentStyle()}
    >
      <Card.Body>
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div className="d-flex align-items-center flex-wrap">
            <strong className="me-2">
              <i className="bi bi-person-circle me-1"></i>
              {comment.author || 'Anonymous User'}
            </strong>
            {comment.status === 'adding' && (
              <Badge bg="success" className="me-2">
                <i className="bi bi-clock me-1"></i>
                Adding...
              </Badge>
            )}
            {comment.status === 'deleting' && (
              <Badge bg="danger" className="me-2">
                <i className="bi bi-trash me-1"></i>
                Deleting...
              </Badge>
            )}
            {comment.status === 'updating' && (
              <Badge bg="warning" className="me-2">
                <i className="bi bi-pencil me-1"></i>
                Updating...
              </Badge>
            )}
          </div>
          <div className="d-flex align-items-center gap-2">
            <small className="text-muted">
              <i className="bi bi-clock me-1"></i>
              {comment.publicationTime.format('MMM DD, YYYY HH:mm:ss')}
            </small>
            {canEditOrDelete && !isEditing && comment.status !== 'deleting' && (
              <>
                <Button
                  variant="outline-warning"
                  size="sm"
                  onClick={() => startEditComment(comment)}
                  title="Edit comment"
                  disabled={comment.status === 'updating'}
                >
                  <i className="bi bi-pencil"></i>
                </Button>
                <Button
                  variant="outline-danger"
                  size="sm"
                  onClick={() => confirmDeleteComment(comment)}
                  title="Delete comment"
                >
                  <i className="bi bi-trash"></i>
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Content or Edit Form */}
        {isEditing ? (
          <div className="mb-3">
            <Form.Group className="mb-3">
              <Form.Control
                as="textarea"
                rows={4}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                disabled={isUpdating}
                required
              />
            </Form.Group>
            <div className="d-flex gap-2">
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={cancelEditComment}
                disabled={isUpdating}
              >
                <i className="bi bi-x-circle me-1"></i>
                Cancel
              </Button>
              <Button
                variant="success"
                size="sm"
                onClick={() => handleUpdateComment(comment.id)}
                disabled={isUpdating || !editText.trim()}
              >
                {isUpdating ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-1" />
                    Updating...
                  </>
                ) : (
                  <>
                    <i className="bi bi-check-circle me-1"></i>
                    Update
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          <Card.Text style={{ whiteSpace: 'pre-line' }}>
            {comment.text.replace(/\\n/g, '\n')}
          </Card.Text>
        )}

        {/* Like section */}
        <div className="d-flex justify-content-between align-items-center mt-2">
          {isLogged && !isEditing && (
            <Button
              variant="link"
              size="sm"
              className={`p-0 border-0 d-flex align-items-center ${comment.isInteresting ? 'text-danger' : 'text-muted'}`}
              onClick={() => handleLikeComment(comment.id)}
              disabled={likingComments.has(comment.id)}
              title={comment.isInteresting ? "Unlike comment" : "Like comment"}
              style={{ textDecoration: 'none' }}
            >
              {likingComments.has(comment.id) ? (
                <Spinner animation="border" size="sm" className="me-1" />
              ) : (
                <i className={`bi ${comment.isInteresting ? 'bi-heart-fill' : 'bi-heart'} me-1`}></i>
              )}
              <span className="small">{comment.likes || 0}</span>
            </Button>
          )}
          {comment.status === 'adding' && (
            <small className="text-success">
              <i className="bi bi-upload me-1"></i>
              Saving...
            </small>
          )}
        </div>
      </Card.Body>
    </Card>
  );
}

export {CommentCard};
