import React from 'react';
import { Link } from 'react-router-dom';

const Unauthorized = () => (
  <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-4 py-16 text-center">
    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">403</p>
    <h1 className="font-display text-3xl font-semibold tracking-tight">Not authorized</h1>
    <p className="text-muted-foreground">You do not have access to this page.</p>
    <div className="flex gap-3">
      <Link to="/" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
        Go home
      </Link>
      <Link to="/dashboard" className="text-sm font-medium text-muted-foreground underline-offset-4 hover:underline">
        Dashboard
      </Link>
    </div>
  </div>
);

export default Unauthorized;
