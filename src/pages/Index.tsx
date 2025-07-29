import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Navigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { FileUpload } from '@/components/FileUpload';
import { ArrowRight, Building2, MapPin, BarChart3 } from 'lucide-react';

const Index = () => {
  const { user, loading } = useAuth();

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

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Building2 className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold font-playfair">LotPilot</h1>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => window.location.href = '/auth'}>
              Sign In
            </Button>
            <Button onClick={() => window.location.href = '/auth'}>
              Get Started
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section py-20 px-4">
        <div className="container mx-auto text-center">
          <h2 className="text-5xl font-bold font-playfair mb-6 animate-fade-in">
            AI-Powered Subdivision Planning
          </h2>
          <p className="text-xl text-white/90 mb-8 max-w-3xl mx-auto animate-fade-in">
            Transform topographic surveys into optimized subdivision layouts with advanced AI analysis.
          </p>
          <Button size="lg" className="text-lg px-8 py-6 shadow-glow" onClick={() => window.location.href = '/auth'}>
            Start Planning Now
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </section>

      {/* Quick Upload Section */}
      <section className="py-16 px-4 bg-secondary">
        <div className="container mx-auto max-w-4xl">
          <div className="text-center mb-12">
            <h3 className="text-3xl font-bold font-playfair mb-4">Try It Now</h3>
            <p className="text-lg text-muted-foreground">
              Upload a survey file to see how LotPilot works
            </p>
          </div>
          
          <Card className="professional-card">
            <CardContent className="p-8">
              <FileUpload 
                onFileUploaded={() => window.location.href = '/auth'}
                acceptedFileTypes={['.pdf', '.dwg', '.dxf', '.jpg', '.jpeg', '.png']}
              />
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h3 className="text-4xl font-bold font-playfair mb-4">Professional Planning Tools</h3>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="stat-card">
              <MapPin className="h-12 w-12 text-primary mx-auto mb-4" />
              <h4 className="text-xl font-semibold mb-3">Survey Analysis</h4>
              <p className="text-muted-foreground">AI-powered analysis of topographic surveys</p>
            </div>
            
            <div className="stat-card">
              <Building2 className="h-12 w-12 text-primary mx-auto mb-4" />
              <h4 className="text-xl font-semibold mb-3">Zoning Compliance</h4>
              <p className="text-muted-foreground">Automatic compliance with local requirements</p>
            </div>
            
            <div className="stat-card">
              <BarChart3 className="h-12 w-12 text-primary mx-auto mb-4" />
              <h4 className="text-xl font-semibold mb-3">Layout Optimization</h4>
              <p className="text-muted-foreground">Generate optimized subdivision layouts</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Index;