import { Card, Form, Button, Spinner } from 'react-bootstrap';

function AddCommentForm({
  newComment,
  setNewComment,
  isSubmitting,
  handleSubmitComment,
  commentLimitReached,
  user
}) {
  const handleClear = () => setNewComment('');

  return (
    <Card className="mb-4 shadow-sm">
      <Card.Header className="bg-primary bg-opacity-10">
        <h6 className="mb-0">
          <i className="bi bi-plus-circle me-2"></i>
          Add a Comment
        </h6>
      </Card.Header>
      <Card.Body>
        <Form onSubmit={handleSubmitComment}>
          <Form.Group className="mb-3">
            <Form.Control
              as="textarea"
              rows={3}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={commentLimitReached ? "Comment limit reached" : "Write your comment here..."}
              disabled={isSubmitting || commentLimitReached}
              required
            />
          </Form.Group>
          <div className="d-flex justify-content-between align-items-center">
            <small className="text-muted">
              Posting as: <strong>{user?.username || 'Anonymous User'}</strong>
            </small>
            <div className="d-flex gap-2">
              <Button 
                type="button"
                variant="outline-secondary"
                onClick={handleClear}
                disabled={isSubmitting || !newComment.trim()}
                size="sm"
              >
                <i className="bi bi-x-circle me-1"></i>
                Clear
              </Button>
              <Button 
                type="submit" 
                variant="primary"
                disabled={isSubmitting || !newComment.trim()}
              >
                {isSubmitting ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-1" />
                    Posting...
                  </>
                ) : (
                  <>
                    <i className="bi bi-send me-1"></i>
                    Post Comment
                  </>
                )}
              </Button>
            </div>
          </div>
        </Form>
      </Card.Body>
    </Card>
  );
}

export {AddCommentForm};
