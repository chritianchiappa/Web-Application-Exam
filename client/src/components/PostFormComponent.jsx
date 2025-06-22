import { useState } from 'react';
import { Form, Button, Card, Container, Spinner, Alert, Row, Col, Modal } from 'react-bootstrap';
import { useNavigate } from 'react-router';

export function PostForm(props) {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [maxComments, setMaxComments] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [success, setSuccess] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccess(false);

    // Some validations
    if (!title.trim()) {
      setErrorMsg('Title is required.');
      setLoading(false);
      return;
    }
    
    if (!text.trim()) {
      setErrorMsg('Post content is required.');
      setLoading(false);
      return;
    }

    const post = {
      title: title.trim(),
      text: text.trim(),
      maxComments: maxComments ? parseInt(maxComments) : undefined,
    };

    try {
      await props.addPost(post);
      setTitle('');
      setText('');
      setMaxComments('');
      setSuccess(true);
      
      // Navigate after a brief delay to show success message
      setTimeout(() => {
        navigate('/');
      }, 1500);
    } catch (err) {
      setErrorMsg(err?.error || 'Failed to submit the post. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    // Check if user has entered any content
    if (title.trim() || text.trim() || maxComments) {
      setShowConfirmModal(true);
    } else {
      navigate('/');
    }
  };

  const handleConfirmLeave = () => {
    setShowConfirmModal(false);
    navigate('/');
  };

  const handleCancelLeave = () => {
    setShowConfirmModal(false);
  };

  const resetForm = () => {
    setTitle('');
    setText('');
    setMaxComments('');
    setErrorMsg('');
    setSuccess(false);
  };

  return (
    <Container className="my-4 d-flex justify-content-center">
      <Card style={{ width: '100%', maxWidth: '700px' }} className="shadow-sm">
        <Card.Body>
          <Card.Title className="mb-4 text-center fs-3">
            <i className="bi bi-pencil-square me-2"></i>
            Create a New Post
          </Card.Title>
          
          {errorMsg && (
            <Alert variant="danger" dismissible onClose={() => setErrorMsg('')}>
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {errorMsg}
            </Alert>
          )}
          
          {success && (
            <Alert variant="success">
              <i className="bi bi-check-circle-fill me-2"></i>
              Post submitted successfully! Redirecting...
            </Alert>
          )}

          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3" controlId="postTitle">
              <Form.Label>
                Title <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                type="text"
                placeholder="Enter a catchy title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                disabled={loading}
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="postText">
              <Form.Label>
                Content <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={6}
                placeholder="Write your post content here..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                required
                disabled={loading}
              />
            </Form.Group>

            <Form.Group className="mb-4" controlId="postMaxComments">
              <Form.Label>
                Max Comments (optional)
              </Form.Label>
              <Form.Control
                type="number"
                min={0}
                placeholder="e.g. 10"
                value={maxComments}
                onChange={(e) => setMaxComments(e.target.value)}
                disabled={loading}
              />
              <Form.Text className="text-muted">
                Leave empty for unlimited comments
              </Form.Text>
            </Form.Group>

            <Row className="g-2">
              <Col xs={12} sm={6} md={4}>
                <Button
                  variant="outline-secondary"
                  onClick={handleCancel}
                  disabled={loading}
                  className="w-100 d-flex align-items-center justify-content-center gap-2"
                >
                  <i className="bi bi-x-circle" />
                  <span>Cancel</span>
                </Button>
              </Col>
              
              <Col xs={12} sm={6} md={4}>
                <Button
                  type="button"
                  variant="outline-warning"
                  onClick={resetForm}
                  disabled={loading}
                  className="w-100 d-flex align-items-center justify-content-center gap-2"
                >
                  <i className="bi bi-arrow-clockwise" />
                  <span>Reset</span>
                </Button>
              </Col>
              
              <Col xs={12} md={4}>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={loading || !title.trim() || !text.trim()}
                  className="w-100 d-flex align-items-center justify-content-center gap-2"
                >
                  {loading ? (
                    <>
                      <Spinner animation="border" size="sm" />
                      <span>Posting...</span>
                    </>
                  ) : (
                    <>
                      <i className="bi bi-send-fill" />
                      <span>Post</span>
                    </>
                  )}
                </Button>
              </Col>
            </Row>
          </Form>
        </Card.Body>
      </Card>

      {/* Confirmation Modal */}
      <Modal show={showConfirmModal} onHide={handleCancelLeave} centered>
        <Modal.Header closeButton>
          <Modal.Title>
            <i className="bi bi-exclamation-triangle me-2 text-warning"></i>
            Unsaved Changes
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          You have unsaved changes. Are you sure you want to leave without posting?
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCancelLeave}>
            <i className="bi bi-arrow-left me-2"></i>
            Stay Here
          </Button>
          <Button variant="danger" onClick={handleConfirmLeave}>
            <i className="bi bi-box-arrow-left me-2"></i>
            Leave Without Saving
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}