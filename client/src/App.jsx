import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import { useState , useEffect} from 'react'
import { Container, Navbar, Button} from 'react-bootstrap';
import { Routes, Route, Outlet, Link, Navigate, useLocation } from 'react-router';
import './App.css'
import { PostComponent } from './components/PostComponent.jsx';
import { CommentsComponent } from './components/CommentsComponent.jsx';
import { LoginForm, TotpForm } from './components/AuthComponent.jsx';
import { PostForm } from './components/PostFormComponent.jsx';


import API from './API.js';
import dayjs from 'dayjs';

function Header(props) {
  const displayName = props.user?.username || "Anonymous User"; 

  return (
    <Navbar bg="dark" variant="dark" className="px-3" style={{ minHeight: '70px' }}> 
      <Container fluid className="d-flex justify-content-between align-items-center">
        <Navbar.Brand className="me-auto"> 
          {props.appName || "Quorum"}
          <i className="bi bi-chat-heart-fill ms-1" />
        </Navbar.Brand>
        <div className="mx-auto d-flex align-items-center"> 
          <Navbar.Text className="fs-5 text-center"> 
            {displayName}
            {props.loggedInTotp && (
              <span className="ms-2 badge bg-primary">Admin</span>
            )}
          </Navbar.Text>
        </div>
        <div className="ms-auto"> 
          {props.user ? (
              <>
                {!props.loggedInTotp && props.user.isAdmin && (
                  <Link to="/login">
                    <Button variant="warning" className="me-2">
                      <i className="bi bi-shield-lock me-1"></i>
                      Verify TOTP
                    </Button>
                  </Link>
                )}
                <Button variant="danger" onClick={props.logout}>
                  Logout
                </Button>
              </>
            ) : (
              <Link to="/login">
                <Button variant="success">
                  Login
                </Button>
              </Link>
            )}
        </div>
      </Container>
    </Navbar>
  );
}
function App() {

  // User States
   const [user, setUser ] = useState(undefined);
   const [loggedIn, setLoggedIn] = useState(false);
   const [loggedInTotp, setLoggedInTotp] = useState(false);
   const [errorMsg, setErrorMsg] = useState('');

  // Post States
   const [posts, setPosts] = useState([]);
   const [postsLoading, setPostsLoading] = useState(true);
   const [postsError, setPostsError] = useState('');

   // Comments States
  const [comments, setComments] = useState({});  // Object with postId as key
  const [commentsLoading, setCommentsLoading] = useState({});
  const [commentsError, setCommentsError] = useState({});
  const location = useLocation();
   
function handleError(err, context = 'general') {
  let errMsg = 'Unknown error';
  
    if (err.errors) {
      if (err.errors[0].msg) {
    errMsg = err.errors[0].msg;
      }
    } else {
      if (err.error) {
    errMsg = err.error;
      }
  }
  
  // Set context-specific error or global error
  if (context === 'posts') {
    setPostsError(errMsg);
  } else if (context.startsWith('comments-')) {
    const postId = context.split('-')[1];
    setCommentsError(prev => ({ ...prev, [postId]: errMsg }));
  } else {
    setErrorMsg(errMsg);
  }
}
  
  useEffect(()=> {
    const checkAuth = async() => {
      try {
        // here you have the user info, if already logged in
        const user = await API.getUserInfo();
        setLoggedIn(true);
        setUser(user);
        if (user.isTotp)
          setLoggedInTotp(true);
      } catch(err) {
        //user is not yet authenticated
      }
    };
    checkAuth();
  }, []);

  useEffect(() => {
    setErrorMsg('');
    setPostsError('');
    setCommentsError({});
  }, [location.pathname]);

   const refreshUserInfo = async () => {
    try {
      const user = await API.getUserInfo();
      setUser(user);
      if (user.isTotp) {
        setLoggedInTotp(true);
      }
    } catch (err) {
      console.error('Error refreshing user info:', err);
    }
  };

    // Fetch posts function
  const fetchPosts = async () => {
    try {
      setPostsLoading(true);
      setPostsError('');
      const fetchedPosts = await API.getAllPosts();
      // Sort descending by publicationTime (most recent first)
      const sortedPosts = [...fetchedPosts].sort((a, b) =>
        b.publicationTime.unix() - a.publicationTime.unix()
      );
      setPosts(sortedPosts);
    } catch (err) {
      console.error('Error fetching posts:', err);
      setPostsError('Failed to load posts. Please try again later.');
    } finally {
      setPostsLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [loggedIn,loggedInTotp]); // Re-fetch when auth state changes
  
  function deletePost(id) {
  // Optimistic update - mark as deleting
  setPosts(postList => 
    postList.map(e => e.id === id ? Object.assign({}, e, {status:'deleted'}) : e)
  );
  return API.deletePost(id)
    .then(() => {
      // Success - refresh the posts to get updated list
      fetchPosts();
    })
    .catch((err) => {
      // Failure - revert the optimistic update
      setPosts(postList => 
        postList.map(e => e.id === id ? Object.assign({}, e, {status: undefined}) : e)
      );
      handleError(err);
      throw err; // Re-throw so PostComponent can show error modal
    });
  }

  async function addPost(post) {
    try {
      const postToSend = {
        ...post,
        authorId: user.id,
        currentComments: 0,
      };

      await API.addPost(postToSend);

      await fetchPosts();  // Refresh the post list from server

    } catch (err) {
      handleError(err, 'posts');
      throw err; 
    }
  }

  // ------------------Comments functions-----------------

 const fetchComments = async (postId) => {
    try {
      setCommentsLoading(prev => ({ ...prev, [postId]: true }));
      setCommentsError(prev => ({ ...prev, [postId]: '' }));
      
      setComments(prev => ({ ...prev, [postId]: [] }));
      const fetchedComments = await API.getCommentsByPostId(postId);
      
      const sortedComments = fetchedComments.sort((a, b) => 
        b.publicationTime.unix() - a.publicationTime.unix()
      );
      
      setComments(prev => ({ ...prev, [postId]: sortedComments }));
    } catch (err) {
      handleError(err, `comments-${postId}`);
    } finally {
      setCommentsLoading(prev => ({ ...prev, [postId]: false }));
    }
 };

const addComment = async (postId, commentText) => {
    const isAnonymous = !user;

    const commentData = {
      postId: parseInt(postId),
      text: commentText.trim(),
    };

    // Create temporary comment with a unique temporary ID
    const tempId = `temp_${Date.now()}_${Math.random()}`;
    const tempComment = {
      ...commentData,
      id: tempId, // Use a unique temporary ID
      author: user?.username || 'Anonymous User',
      authorId: user?.id || null,
      likes: 0,
      isInteresting: false,
      status: 'adding',
      publicationTime: dayjs() // Add current time for display
    };

    // Optimistic update
    setComments(prev => ({
      ...prev,
      [postId]: [tempComment, ...(prev[postId] || [])]
    }));

    try {
      const response = await API.addComment(commentData);
      
      // The API should return the complete comment object or at least the ID
      const realComment = {
        ...tempComment,
        id: response.id || response, // Handle both cases: full object or just ID
        status: 'published'
      };
      
      // Replace the temporary comment with the real one
      setComments(prev => ({
        ...prev,
        [postId]: prev[postId]?.map(c => 
          c.id === tempId ? realComment : c
        ) || []
      }));

      // Update post comment count for authenticated users
      if (!isAnonymous) {
        setPosts(prevPosts =>
          prevPosts.map(p =>
            p.id === parseInt(postId)
              ? { ...p, commentsCount: (p.commentsCount || 0) + 1 }
              : p
          )
        );
      }

      // Refresh data from server to ensure consistency
      await fetchComments(postId);

    } catch (err) {
      // Remove failed comment using the temporary ID
      setComments(prev => ({
        ...prev,
        [postId]: prev[postId]?.filter(c => c.id !== tempId) || []
      }));
      throw err;
    }
  };

    const updateComment = async (postId, commentId, newText) => {
    // Optimistic update
    setComments(prev => ({
      ...prev,
      [postId]: prev[postId]?.map(c =>
        c.id === commentId ? { ...c, text: newText, status: 'updating' } : c
      ) || []
    }));

    try {
      // Make API call
      await API.editComment(commentId, newText);
      
      // Update status to published after successful update
        setComments(prev => ({
          ...prev,
          [postId]: prev[postId]?.map(c =>
            c.id === commentId ? { ...c, status: 'published' } : c
          ) || []
        }));

    } catch (err) {
      // Revert optimistic update on error
      fetchComments(postId); // Refetch to get original state
      throw err;
    }
  };
const deleteComment = async (postId, commentId) => {
  // Optimistic update: mark comment as deleting
  setComments(prev => ({
    ...prev,
    [postId]: prev[postId]?.map(c =>
      c.id === commentId ? { ...c, status: 'deleting' } : c
    ) || []
  }));

  try {
    const result = await API.deleteComment(commentId, postId);


    // Simulate API delay
      setComments(prev => ({
        ...prev,
        [postId]: prev[postId]?.filter(c => c.id !== commentId) || []
      }));

      // Use currentComments from backend instead of decrementing manually
      setPosts(prevPosts =>
        prevPosts.map(p =>
          p.id === parseInt(postId)
            ? { ...p, commentsCount: result.currentComments }
            : p
        )
      );

  } catch (err) {
    // Revert optimistic update on error
    setComments(prev => ({
      ...prev,
      [postId]: prev[postId]?.map(c =>
        c.id === commentId ? { ...c, status: 'published' } : c
      ) || []
    }));
    throw err;
  }
};
  const likeComment = async (postId, commentId) => {
    try {
      // Find the comment and toggle the like status
      const currentComments = comments[postId] || [];
      const commentIndex = currentComments.findIndex(c => c.id === commentId);
      
      if (commentIndex === -1) return;

      
      const comment = currentComments[commentIndex];
      const newIsInteresting = !comment.isInteresting;
      const newLikes = newIsInteresting ? (comment.likes || 0) + 1 : Math.max((comment.likes || 0) - 1, 0);
      
      // Optimistic update
      setComments(prev => ({
        ...prev,
        [postId]: prev[postId]?.map(c =>
          c.id === commentId 
            ? { ...c, isInteresting: newIsInteresting, likes: newLikes }
            : c
        ) || []
      }));

      // Make API call
      await API.likeComment(commentId, newIsInteresting);
      
    } catch (err) {
      // Revert optimistic update on error
      setComments(prev => ({
        ...prev,
        [postId]: prev[postId]?.map(c =>
          c.id === commentId 
            ? { ...c, isInteresting: !c.isInteresting, likes: c.isInteresting ? (c.likes || 0) - 1 : (c.likes || 0) + 1 }
            : c
        ) || []
      }));
      throw err;
    }
  };

  // -------------------------------------------------------------------------
  const doLogOut = async () => {
    const clearUserState = () => {
    setLoggedIn(false);
    setUser(undefined);
    setLoggedInTotp(false);
    setComments({});
    setCommentsError({});
    setErrorMsg('');
    };
    try {
    // Clear state first for immediate UI feedback
    clearUserState();
    
    // Then attempt server logout
    await API.logOut();
    
    } catch (err) {
    // Just handle the error message
    handleError(err);
    }
  };
  const loginSuccessful = (user) => {
    setUser(user);
    setLoggedIn(true);
    setCommentsError({});
  };
  return (
    <Routes>
      <Route element={<Layout user={user} loggedInTotp={loggedInTotp} logout={doLogOut} />}>
        <Route path="/" element={<PostComponent 
            posts={posts}
            loading={postsLoading}
            error={postsError}
            user={user}
            loggedIn={loggedIn}
            loggedInTotp={loggedInTotp}
            deletePost={deletePost}
            fetchPosts={fetchPosts}
          />} />
        <Route path="/add" element={
          loggedIn
            ? <PostForm user={user} addPost={addPost} />
            : <Navigate to="/" />
        } />
        <Route path="/posts/:postId/comments" element={
          <CommentsComponent 
            user={user}
            loggedIn={loggedIn}
            loggedInTotp={loggedInTotp}
            posts={posts}
            comments={comments}
            commentsLoading={commentsLoading}
            commentsError={commentsError}
            fetchComments={fetchComments}
            fetchPosts={fetchPosts}
            addComment={addComment}
            updateComment={updateComment}
            deleteComment={deleteComment}
            likeComment={likeComment} 
            handleError={handleError}
          />
        } />
      </Route>
      <Route path='/login' element={ 
         <LogIn loginSuccessful={loginSuccessful} loggedIn={loggedIn} user={user} 
           loggedInTotp={loggedInTotp} setLoggedInTotp={setLoggedInTotp} refreshUserInfo={refreshUserInfo}/>} />
      <Route path='/*' element={<DefaultRoute />} />
    </Routes>
  );
}

function LogIn(props) {
  
  if (props.loggedIn) {
    // Check if user is admin AND hasn't completed TOTP yet
    if (props.user?.isAdmin && !props.loggedInTotp) {
      return <TotpForm 
        totpSuccessful={async () => {
          // First refresh user info from server to get updated isTotp status
          await props.refreshUserInfo();
          // Then set local state
          props.setLoggedInTotp(true);
        }} 
      />;
    } else {
      return <Navigate replace to='/' />;
    }
  } else {
    // Not logged in at all - show login form
    return <LoginForm loginSuccessful={props.loginSuccessful} />;
  }
}
function Layout(props) {
  return (
    <>
      <Header 
        user={props.user} 
        logout={props.logout} 
        loggedInTotp={props.loggedInTotp} 
      />
      <Container fluid>
        <Outlet />
      </Container>
    </>
  )
}
function DefaultRoute() {
  return (
    <Container fluid className="d-flex flex-column justify-content-center align-items-center min-vh-100">
      <p className="my-2 text-center">This is not a valid page!</p>
      <Link to='/'>Go back to main page</Link>
    </Container>
  );
}
export default App;
