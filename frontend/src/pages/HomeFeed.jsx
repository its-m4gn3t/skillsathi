import React from 'react';
import { Link } from 'react-router-dom';

const HomeFeed = () => (
  <div className="space-y-4 py-4">
    <h1 className="font-display text-3xl font-semibold tracking-tight">Home</h1>
    <p className="text-muted-foreground">Your Skillsathi home feed is on its way.</p>
    <Link to="/skills" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
      Explore skills
    </Link>
  </div>
);

export default HomeFeed;
