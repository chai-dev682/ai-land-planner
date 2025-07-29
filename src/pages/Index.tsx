import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Navigate } from 'react-router-dom';
import { CreateProjectDialog } from '@/components/CreateProjectDialog';

const Index = () => {
  const { user, signOut, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // If user is authenticated, redirect to dashboard
  return <Navigate to="/dashboard" replace />;

};

export default Index;
