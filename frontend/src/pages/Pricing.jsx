import React from 'react';
import { Link } from 'react-router-dom';

const Pricing = () => (
  <div className="mx-auto max-w-4xl space-y-4 px-4 py-10 sm:px-6 lg:px-8">
    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Plans</p>
    <h1 className="font-display text-3xl font-semibold tracking-tight">Plans &amp; pricing</h1>
    <p className="text-muted-foreground">Plan details are on their way.</p>
    <Link to="/signup" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
      Create an account
    </Link>
  </div>
);

export default Pricing;
