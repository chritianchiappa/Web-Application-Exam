import { Modal, Button, Card, Alert } from 'react-bootstrap';

function DeleteCommentModal({ show, onClose, onDelete, commentToDelete }) {
  return (
    <Modal show={show} onHide={onClose} aria-labelledby="delete-comment-title">
      <Modal.Header closeButton>
        <Modal.Title id="delete-comment-title">
          <i className="bi bi-exclamation-triangle text-danger me-2"></i>
          Delete Comment
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p>Are you sure you want to delete this comment?</p>
        {commentToDelete && (
          <Card className="bg-light">
            <Card.Body>
              <div className="mb-2">
                <small className="text-muted">
                  <i className="bi bi-person-circle me-1"></i>
                  Comment by: <strong>{commentToDelete.author}</strong>
                </small>
                <br />
                <small className="text-muted">
                  <i className="bi bi-clock me-1"></i>
                  {commentToDelete.publicationTime.format('MMM DD, YYYY HH:mm')}
                </small>
              </div>
              <Card.Text className="mt-1" style={{whiteSpace: 'pre-line'}}>
                {commentToDelete.text}
              </Card.Text>
            </Card.Body>
          </Card>
        )}
        <Alert variant="warning" className="mt-3 mb-0">
          <small>
            <i className="bi bi-exclamation-triangle me-1"></i>
            This action cannot be undone.
          </small>
        </Alert>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onClose}>
          <i className="bi bi-x-circle me-1"></i>
          Cancel
        </Button>
        <Button variant="danger" onClick={() => onDelete(commentToDelete?.id)}>
          <i className="bi bi-trash me-1"></i>
          Delete Comment
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export {DeleteCommentModal};
