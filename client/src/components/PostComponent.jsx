import { useState } from 'react';
import { Card, Container, Row, Col, Badge, Spinner, Alert, Button, Modal } from 'react-bootstrap';
import { useNavigate } from 'react-router';

function PostComponent(props) {
  const navigate = useNavigate();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [postToDelete, setPostToDelete] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Determine user permissions
  const isLogged = props.loggedIn;
  const canModerate = props.user?.isAdmin && props.loggedInTotp;

  const handleNewPost = () => {
    navigate('/add');
  };

  const handleDeletePost = (postId) => {
    setPostToDelete(postId);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    setShowDeleteModal(false);
    try {
      await props.deletePost(postToDelete);
      setPostToDelete(null);
    } catch (err) {
      setErrorMessage('Failed to delete post. Please try again.');
      setShowErrorModal(true);
      setPostToDelete(null);
    }
  };

  const handleCancelDelete = () => {
    setShowDeleteModal(false);
    setPostToDelete(null);
  };

  const handleCloseError = () => {
    setShowErrorModal(false);
    setErrorMessage('');
  };

  const handleViewComments = (postId) => {
    navigate(`/posts/${postId}/comments`);
  };

  if (props.loading) {
    return (
      <Container className="text-center mt-5">
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
        <p className="mt-2">Loading posts...</p>
      </Container>
    );
  }

  if (props.error) {
    return (
      <Container className="mt-3">
        <Alert variant="danger">
          {props.error}
        </Alert>
      </Container>
    );
  }

  if (props.posts.length === 0) {
    return (
      <Container className="mt-3">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h2 className="mb-0">
            <i className="bi bi-chat-dots me-2"></i>
            Forum Posts
          </h2>
          {isLogged && (
            <Button variant="outline-primary" size="sm" onClick={handleNewPost}>
              <i className="bi bi-plus-lg me-1"></i>
              New Post
            </Button>
          )}
        </div>
        <Alert variant="info">
          No posts available yet.
          {isLogged && " Be the first to create one!"}
        </Alert>
      </Container>
    );
  }

  // Function to determine card style based on status
  const getCardStyle = (post) => {
    switch(post.status) {
      case 'deleted':
        return { border: '2px solid #dc3545', opacity: 0.7 };
      default:
        return {};
    }
  };

  return (
    <Container className="mt-3">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">
          <i className="bi bi-chat-dots me-2"></i>
          Forum Posts
        </h2>
        <div className="d-flex gap-2">
          {isLogged && (
            <Button variant="outline-primary" size="sm" onClick={handleNewPost}>
              <i className="bi bi-plus-lg me-1"></i>
              New Post
            </Button>
          )}
          <Button variant="outline-secondary" size="sm" onClick={props.fetchPosts}>
            <i className="bi bi-arrow-clockwise me-1"></i>
            Refresh
          </Button>
        </div>
      </div>

      <Row>
        {props.posts.map(post => (
          <Col key={post.id} xs={12} className="mb-3">
            <Card 
              className="h-100 shadow-sm" 
              style={getCardStyle(post)}
            >
              <Card.Header 
                className={`d-flex justify-content-between align-items-center ${
                  post.status === 'deleted' ? 'bg-danger bg-opacity-10' : 'bg-light'
                }`}
              >
                <div>
                  <strong>{post.title}</strong>
                  {post.status === 'deleted' && (
                    <Badge bg="danger" className="ms-2">
                      Deleting...
                    </Badge>
                  )}
                  <Badge bg="secondary" className="ms-2">
                    {post.commentsCount || 0}/{post.maxComments ?? '∞'} comments
                  </Badge>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <small className="text-muted">
                    {post.publicationTime ? post.publicationTime.format('MMM DD, YYYY HH:mm:ss') : 'Unknown date'}
                  </small>
                  {/* Admin actions - hide delete button if already being deleted */}
                  {(canModerate || (isLogged && props.user?.id === post.authorId)) && post.status !== 'deleted' && (
                    <div className="d-flex gap-1">
                      <Button 
                        variant="outline-danger" 
                        size="sm"
                        onClick={() => handleDeletePost(post.id)}
                      >
                        <i className="bi bi-trash"></i>
                      </Button>
                    </div>
                  )}
                </div>
              </Card.Header>
              <Card.Body>
                <Card.Text style={{whiteSpace: 'pre-line'}}>
                  {post.text.replace(/\\n/g, '\n')}
                </Card.Text>
                <div className="d-flex justify-content-between align-items-center">
                  <small className="text-muted">
                    <i className="bi bi-person-circle me-1"></i>
                    By: {post.author}
                  </small>
                  <div className="d-flex align-items-center gap-2">
                      <Button 
                        variant="outline-primary" 
                        size="sm"
                        onClick={() => handleViewComments(post.id)}>
                        <i className="bi bi-chat-dots me-1"></i>
                        View Comments
                      </Button>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>

      {/* Delete Confirmation Modal */}
      <Modal show={showDeleteModal} onHide={handleCancelDelete} centered>
        <Modal.Header closeButton>
          <Modal.Title>
            <i className="bi bi-exclamation-triangle me-2 text-danger"></i>
            Confirm Delete
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Are you sure you want to delete this post? This action cannot be undone.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCancelDelete}>
            <i className="bi bi-x-circle me-2"></i>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleConfirmDelete}>
            <i className="bi bi-trash me-2"></i>
            Delete Post
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Error Modal */}
      <Modal show={showErrorModal} onHide={handleCloseError} centered>
        <Modal.Header closeButton>
          <Modal.Title>
            <i className="bi bi-exclamation-circle me-2 text-danger"></i>
            Error
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {errorMessage}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="primary" onClick={handleCloseError}>
            <i className="bi bi-check-lg me-2"></i>
            OK
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}

export { PostComponent };