import React from 'react';
import { MessageSquare, Users, Sparkles, Heart } from 'lucide-react';
import EmptyState from '../components/common/EmptyState';

const CommunityPage = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-black dark:text-white">Student Community Forum</h1>
        <p className="text-sm text-slate-500">Ask campus questions, share PG reviews, and find MITAOE roommates.</p>
      </div>

      <EmptyState
        icon={MessageSquare}
        title="Community Discussions Opening Soon"
        description="Connect with senior MITAOE students, find roommate pairs, and vote on the best messes in Alandi."
        actionLabel="Explore Verified Housing"
        onAction={() => window.location.href = '/listings'}
      />
    </div>
  );
};

export default CommunityPage;
