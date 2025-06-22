import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router';
import { Container, Card, Button, Alert, Spinner,  Badge,} from 'react-bootstrap';
import {CommentCard} from './CommentCard';
import {AddCommentForm} from './AddCommentForm';
import {DeleteCommentModal} from './DeleteCommentModal';

function CommentsComponent(props) {
  const { postId } = useParams();
  
  // Local UI state only (form and modal states)
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState(null);
  const [likingComments, setLikingComments] = useState(new Set());
  
  // Edit functionality state
  const [editingComment, setEditingComment] = useState(null);
  const [editText, setEditText] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // Get centralized states from props
  const comments = props.comments[postId] || [];
  const commentsLoading = props.commentsLoading[postId] || false;
  const commentsError = props.commentsError[postId] || '';
  
  // User permissions
  const isLogged = props.loggedIn;
  const canModerate = props.user?.isAdmin && props.loggedInTotp;

  // Find the specific post
  const post = props.posts.find(p => p.id === parseInt(postId));
  const currentComments = post?.commentsCount || 0;
  const maxReached = post?.maxComments !== null && currentComments >= post?.maxComments;
  const commentLimitReached = isLogged && maxReached;

  // Fetch comments when component mounts or postId changes
  useEffect(() => {
    if (post && !commentsLoading && !commentsError) {
      props.fetchComments(postId);
    }
  }, [postId, post, props.loggedIn, props.loggedInTotp]);

  const handleSubmitComment = async (e) => {
    e.preventDefault();

    try {
      setIsSubmitting(true);
      await props.addComment(postId, newComment.trim());
      setNewComment(''); // Clear form on success
    } catch (err) {
      props.handleError(err, `comments-${postId}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await props.deleteComment(postId, commentId);
      setShowDeleteModal(false);
      setCommentToDelete(null);
    } catch (err) {
      props.handleError(err, `comments-${postId}`);
    }
  };

  const confirmDeleteComment = (comment) => {
    setCommentToDelete(comment);
    setShowDeleteModal(true);
  };

  const startEditComment = (comment) => {
    setEditingComment(comment.id);
    setEditText(comment.text);
  };

  const cancelEditComment = () => {
    setEditingComment(null);
    setEditText('');
  };

  const handleUpdateComment = async (commentId) => {
    if (!editText.trim()) {
      props.handleError({ error: "Comment cannot be empty" }, `comments-${postId}`);
      return;
    }

    try {
      setIsUpdating(true);
      await props.updateComment(postId, commentId, editText.trim());
      setEditingComment(null);
      setEditText('');
    } catch (err) {
      props.handleError(err, `comments-${postId}`);
    } finally {
      setIsUpdating(false);
    }
  };

   const handleLikeComment = async (commentId) => {
    // Prevent multiple rapid clicks
    if (likingComments.has(commentId)) {
      return;
    }

    try {
      setLikingComments(prev => new Set([...prev, commentId]));
      
      await props.likeComment(postId, commentId);
      
    } catch (err) {
      props.handleError(err, `comments-${postId}`);
    } finally {
      setLikingComments(prev => {
        const newSet = new Set(prev);
        newSet.delete(commentId);
        return newSet;
      });
    }
  };

  const handleRetryFetch = () => {
    props.fetchComments(postId);
    props.fetchPosts();
  };

  // If post is not found
  if (!post) {
    return (
      <Container className="mt-3">
        <Alert variant="warning">
          <i className="bi bi-exclamation-triangle me-2"></i>
          Post not found!
        </Alert>
        <Link to="/">
          <Button variant="primary">
            <i className="bi bi-arrow-left me-1"></i>
            Back to Posts
          </Button>
        </Link>
      </Container>
    );
  }

  return (
    <Container className="mt-3">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>
          <i className="bi bi-chat-dots me-2"></i>
          Comments
        </h2>
        <Link to="/">
          <Button variant="outline-secondary">
            <i className="bi bi-arrow-left me-1"></i>
            Back to Posts
          </Button>
        </Link>
      </div>
      
      {/* Post Summary */}
      <Card className="mb-4 shadow-sm">
        <Card.Header className="bg-light">
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">{post.title}</h5>
            <Badge bg="secondary">
              {currentComments} comments
            </Badge>
          </div>
        </Card.Header>
        <Card.Body>
          <Card.Text style={{whiteSpace: 'pre-line'}}>
            {post.text.replace(/\\n/g, '\n')}
          </Card.Text>
          <small className="text-muted">
            <i className="bi bi-person-circle me-1"></i>
            By: {post.author} | 
            <i className="bi bi-calendar-event ms-2 me-1"></i>
            {post.publicationTime?.format('MMM DD, YYYY HH:mm:ss')}
          </small>
        </Card.Body>
      </Card>

      {/* Add Comment Form */}
      <AddCommentForm
        newComment={newComment}
        setNewComment={setNewComment}
        isSubmitting={isSubmitting}
        handleSubmitComment={handleSubmitComment}
        commentLimitReached={commentLimitReached}
        user={props.user}
      />

      {/* Comments List */}
      <div className="mb-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h4 className="mb-0">
            <i className="bi bi-chat-left-text me-2"></i>
            Comments ({currentComments})
          </h4>
          {comments.length > 0 && (
            <Button 
              variant="outline-primary" 
              size="sm"
              onClick={handleRetryFetch}
              disabled={commentsLoading}
            >
              <i className="bi bi-arrow-clockwise me-1"></i>
              Refresh
            </Button>
          )}
        </div>

        {commentsLoading ? (
          <div className="text-center py-4">
            <Spinner animation="border" role="status">
              <span className="visually-hidden">Loading comments...</span>
            </Spinner>
            <p className="mt-2">Loading comments...</p>
          </div>
        ) : commentsError ? (
          <Alert variant="danger">
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <i className="bi bi-exclamation-triangle me-2"></i>
                {commentsError}
              </div>
              <Button 
                variant="outline-danger" 
                size="sm"
                onClick={handleRetryFetch}
              >
                <i className="bi bi-arrow-clockwise me-1"></i>
                Retry
              </Button>
            </div>
          </Alert>
        ) : comments.length === 0 ? (
          <Alert variant="info">
            <i className="bi bi-chat me-2"></i>
            No comments yet.
          </Alert>
        ) : (
          <div className="comments-list">
            {comments.map((comment) => (
              <CommentCard
                key={comment.id}
                comment={comment}
                user={props.user}
                isLogged={isLogged}
                canModerate={canModerate}
                editingCommentId={editingComment}
                editText={editText}
                setEditText={setEditText}
                isUpdating={isUpdating}
                likingComments={likingComments}
                startEditComment={startEditComment}
                cancelEditComment={cancelEditComment}
                handleUpdateComment={handleUpdateComment}
                confirmDeleteComment={confirmDeleteComment}
                handleLikeComment={handleLikeComment}
              />
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteCommentModal
        show={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onDelete={handleDeleteComment}
        commentToDelete={commentToDelete}
      />
    </Container>
  );
}

export { CommentsComponent };