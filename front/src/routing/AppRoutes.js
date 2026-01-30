import React from 'react';
import { 
  BrowserRouter as Router, 
  Switch, 
  Route, 
  Redirect 
} from 'react-router-dom';
import { LazyLoad } from './LazyLoad';
import {
  LazyLogin,
  LazyRegister,
  LazyBlocked,
  LazyPasswordReset,
  LazyDuplicateSession,
  LazyGame,
  LazyGameTest,
  NotFound,
  ServerError
} from './RouteComponents';
import {
  guestLoader,
  gameLoader
} from './Loaders';

// Route wrapper with loader functionality
const RouteWithLoader = ({ component: Component, loader, ...rest }) => {
  const loaderResult = loader ? loader() : null;
  
  // Handle redirects from loader
  if (loaderResult && loaderResult.redirect) {
    return <Redirect to={loaderResult.redirect} />;
  }
  
  return (
    <Route
      {...rest}
      render={(props) => (
        <LazyLoad>
          <Component {...props} loaderData={loaderResult} />
        </LazyLoad>
      )}
    />
  );
};

// Guest route component (redirect if authenticated)
const GuestRoute = ({ component: Component, ...rest }) => (
  <RouteWithLoader
    {...rest}
    component={Component}
    loader={guestLoader}
  />
);

// Game route component
const GameRoute = ({ component: Component, ...rest }) => (
  <RouteWithLoader
    {...rest}
    component={Component}
    loader={gameLoader}
  />
);

const AppRoutes = () => {
  return (
    <Router>
      <Switch>
        {/* Guest routes */}
        <GuestRoute exact path="/" component={LazyLogin} />
        <GuestRoute path="/auth/login" component={LazyLogin} />
        <GuestRoute path="/auth/register" component={LazyRegister} />
        <GuestRoute path="/auth/password-reset" component={LazyPasswordReset} />
        
        {/* Protected routes */}
        <GameRoute exact path="/game" component={LazyGame} />
        <GameRoute path="/game/test" component={LazyGameTest} />
        
        {/* Special routes */}
        <Route path="/auth/blocked" component={LazyBlocked} />
        <Route path="/auth/duplicate-session" component={LazyDuplicateSession} />
        
        {/* Error routes */}
        <Route path="/500" component={ServerError} />
        <Route path="/404" component={NotFound} />
        
        {/* Catch all route */}
        <Route component={NotFound} />
      </Switch>
    </Router>
  );
};

export default AppRoutes;
