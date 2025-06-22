import { Form, Button, Alert, Container, Row, Col, Card, InputGroup } from 'react-bootstrap';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import API from '../API';

function TotpForm(props) {
  const [totpCode, setTotpCode] = useState('');
  const [errorMessage, setErrorMessage] = useState('') ;

  const navigate = useNavigate();

  const doTotpVerify = () => {
    API.totpVerify(totpCode)
      .then( () => {
        setErrorMessage('');
        props.totpSuccessful();
        navigate('/');
      })
      .catch( () => {
        // NB: Generic error message
        setErrorMessage('Wrong code, please try again');
      })
  }

  const handleSubmit = (event) => {
      event.preventDefault();
      setErrorMessage('');

      // Some validation
      let valid = true;
      if (totpCode === '' || totpCode.length !== 6)
          valid = false;
      
      if (valid) {
        doTotpVerify(totpCode);
      } else {
        setErrorMessage('Invalid content in form: either empty or not 6-char long');
      }
  };
  
  return (
    <Container fluid className="min-vh-100 d-flex align-items-center justify-content-center bg-light">
        <Row className="w-100 justify-content-center">
        <Col xs={12} sm={10} md={8} lg={6} xl={4}>
            <Card className="shadow-lg border-0 rounded-4">
            <Card.Body className="p-5">
                <div className="text-center mb-4">
                <div className="bg-primary bg-gradient rounded-circle d-inline-flex align-items-center justify-content-center mb-3" 
                    style={{width: '60px', height: '60px'}}>
                    <i className="bi bi-shield-lock text-white fs-3"></i>
                </div>
                <h2 className="fw-bold text-dark mb-2">Two-Factor Authentication</h2>
                <p className="text-muted mb-0">Enter the 6-digit code from your authenticator app</p>
                </div>
                
                <Form onSubmit={handleSubmit}>
                {errorMessage && (
                    <Alert 
                    variant='danger' 
                    dismissible 
                    onClick={() => setErrorMessage('')}
                    className="rounded-3 border-0"
                    >
                    <i className="bi bi-exclamation-triangle me-2"></i>
                    {errorMessage}
                    </Alert>
                )}
                
                <Form.Group controlId='totpCode' className="mb-4">
                    <Form.Label className="fw-semibold text-dark mb-2">
                    <i className="bi bi-key me-2"></i>
                    Verification Code
                    </Form.Label>
                    <InputGroup>
                    <Form.Control 
                        type='text' 
                        value={totpCode} 
                        onChange={ev => setTotpCode(ev.target.value)}
                        placeholder="000000"
                        className="form-control-lg border-2 rounded-3 text-center fs-4"
                        style={{letterSpacing: '0.5em', fontFamily: 'monospace'}}
                        maxLength="6"
                        autoComplete="one-time-code"
                    />
                    </InputGroup>
                </Form.Group>
                
                <div className="d-grid gap-3">
                    <Button 
                    type='submit' 
                    size="lg" 
                    className="rounded-3 fw-semibold"
                    >
                    <i className="bi bi-check-circle me-2"></i>
                    Verify Code
                    </Button>
                    
                    <Button 
                    variant='outline-secondary' 
                    size="lg"
                    className="rounded-3 fw-semibold"
                    onClick={() => navigate('/')}
                    >
                    <i className="bi bi-arrow-left me-2"></i>
                    Cancel
                    </Button>
                </div>
                </Form>
            </Card.Body>
            </Card>
        </Col>
        </Row>
  </Container>
)
   
}

function LoginForm(props) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const navigate = useNavigate();

  const doLogIn = (credentials) => {
    API.logIn(credentials)
      .then( user => {
        setErrorMessage('');
        props.loginSuccessful(user);
      })
      .catch(err => {
        setErrorMessage('Wrong username or password');
      })
  }
  
  const handleSubmit = (event) => {
      event.preventDefault();
      setErrorMessage('');
      const credentials = { username, password };
      
      let valid = true;
      if(username === '' || password === '')
          valid = false;
      
      if(valid)
      {
        doLogIn(credentials);
      } else {
        // TODO: show a better explanation depending on the error.
        setErrorMessage('Invalid content in form.')
      }
  };

  return (
    <Container fluid className="min-vh-100 d-flex align-items-center justify-content-center bg-light">
        <Row className="w-100 justify-content-center">
        <Col xs={12} sm={10} md={8} lg={6} xl={4}>
            <Card className="shadow-lg border-0 rounded-4">
            <Card.Body className="p-5">
                <div className="text-center mb-4">
                <h2 className="fw-bold text-dark mb-2">Login</h2>
                <p className="text-muted mb-0">Please sign in to your account</p>
                </div>
                
                <Form onSubmit={handleSubmit} noValidate>
                {errorMessage && (
                    <Alert 
                    variant='danger' 
                    dismissible 
                    onClick={() => setErrorMessage('')}
                    className="rounded-3 border-0"
                    >
                    <i className="bi bi-exclamation-triangle me-2"></i>
                    {errorMessage}
                    </Alert>
                )}
                
                <Form.Group controlId='username' className="mb-3">
                    <Form.Label className="fw-semibold text-dark mb-2">
                    <i className="bi bi-envelope me-2"></i>
                    Email Address
                    </Form.Label>
                    <Form.Control 
                    type='email' 
                    value={username} 
                    onChange={ev => setUsername(ev.target.value)}
                    placeholder="Enter your email"
                    className="form-control-lg border-2 rounded-3"
                    autoComplete="email"
                    />
                </Form.Group>
                
                <Form.Group controlId='password' className="mb-4">
                    <Form.Label className="fw-semibold text-dark mb-2">
                    <i className="bi bi-lock me-2"></i>
                    Password
                    </Form.Label>
                    <Form.Control 
                    type='password' 
                    value={password} 
                    onChange={ev => setPassword(ev.target.value)}
                    placeholder="Enter your password"
                    className="form-control-lg border-2 rounded-3"
                    autoComplete="current-password"
                    />
                </Form.Group>
                
                <div className="d-grid gap-3">
                    <Button 
                    type='submit' 
                    size="lg" 
                    className="rounded-3 fw-semibold"
                    >
                    <i className="bi bi-box-arrow-in-right me-2"></i>
                    Sign In
                    </Button>
                    
                    <Button 
                    variant='outline-secondary' 
                    size="lg"
                    className="rounded-3 fw-semibold"
                    onClick={() => navigate('/')}
                    >
                    <i className="bi bi-arrow-left me-2"></i>
                    Cancel
                    </Button>
                </div>
                </Form>
            </Card.Body>
            </Card>
        </Col>
        </Row>
    </Container>
    )
}

export { LoginForm, TotpForm };
