import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Share2, Copy, ExternalLink, Eye, EyeOff, Clock, Globe, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ShareableLinkPlaceholderProps {
  projectId: string;
  projectName: string;
  disabled?: boolean;
}

export const ShareableLinkPlaceholder: React.FC<ShareableLinkPlaceholderProps> = ({
  projectId,
  projectName,
  disabled = false
}) => {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  const [shareableLink, setShareableLink] = useState<string | null>(null);
  const [linkSettings, setLinkSettings] = useState({
    password: '',
    expires: '7days',
    allowDownloads: true,
    showComments: false,
    analytics: true
  });

  // TODO: Implement Supabase Storage integration for public links
  // Required: Supabase Storage bucket configuration and policies
  const handleGenerateLink = async () => {
    setIsGenerating(true);
    
    try {
      console.log('Generating shareable link for project:', projectId);
      console.log('Link settings:', linkSettings);
      
      // Mock implementation - Future enhancement
      // const layoutData = {
      //   projectName,
      //   projectId,
      //   layoutData: analysisData,
      //   settings: linkSettings,
      //   createdAt: new Date().toISOString()
      // };
      
      // const { data, error } = await supabase.storage
      //   .from('shared-layouts')
      //   .upload(`public/${projectId}-${Date.now()}.json`, JSON.stringify(layoutData), {
      //     cacheControl: '3600',
      //     upsert: false
      //   });
      
      // if (error) throw error;
      
      // const { data: { publicUrl } } = supabase.storage
      //   .from('shared-layouts')
      //   .getPublicUrl(data.path);
      
      // Set up mock shareable link
      const mockId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const mockUrl = `${window.location.origin}/shared/${mockId}`;
      
      setTimeout(() => {
        setShareableLink(mockUrl);
        setIsGenerating(false);
        
        toast({
          title: "Shareable Link Generated",
          description: "Link created successfully (demo version)"
        });
      }, 2000);
      
    } catch (error) {
      setIsGenerating(false);
      toast({
        title: "Generation Failed",
        description: "Unable to create shareable link",
        variant: "destructive"
      });
    }
  };

  const copyToClipboard = async () => {
    if (shareableLink) {
      try {
        await navigator.clipboard.writeText(shareableLink);
        toast({
          title: "Copied to Clipboard",
          description: "Link has been copied to your clipboard"
        });
      } catch (error) {
        toast({
          title: "Copy Failed",
          description: "Unable to copy to clipboard",
          variant: "destructive"
        });
      }
    }
  };

  const openLink = () => {
    if (shareableLink) {
      window.open(shareableLink, '_blank');
    }
  };

  const getExpiryText = (expires: string) => {
    switch (expires) {
      case '1day': return '1 day';
      case '7days': return '7 days';
      case '30days': return '30 days';
      case 'never': return 'Never';
      default: return '7 days';
    }
  };

  return (
    <div className="p-4 border rounded-lg space-y-4 bg-muted/20">
      <div className="flex items-center gap-2">
        <Share2 className="h-5 w-5 text-blue-500" />
        <span className="font-medium">Generate Shareable Link</span>
        <Badge variant="secondary">Beta</Badge>
      </div>
      
      <p className="text-sm text-muted-foreground">
        Create a public link to share your layout with clients and stakeholders
      </p>

      {/* Link Settings */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Link Settings</Label>
        
        <div className="grid grid-cols-1 gap-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="allow-downloads" className="text-sm">Allow Downloads</Label>
            <Switch
              id="allow-downloads"
              checked={linkSettings.allowDownloads}
              onCheckedChange={(checked) => 
                setLinkSettings(prev => ({ ...prev, allowDownloads: checked }))
              }
            />
          </div>
          
          <div className="flex items-center justify-between">
            <Label htmlFor="show-comments" className="text-sm">Show Comments</Label>
            <Switch
              id="show-comments"
              checked={linkSettings.showComments}
              onCheckedChange={(checked) => 
                setLinkSettings(prev => ({ ...prev, showComments: checked }))
              }
            />
          </div>
          
          <div className="flex items-center justify-between">
            <Label htmlFor="analytics" className="text-sm">Track Analytics</Label>
            <Switch
              id="analytics"
              checked={linkSettings.analytics}
              onCheckedChange={(checked) => 
                setLinkSettings(prev => ({ ...prev, analytics: checked }))
              }
            />
          </div>
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="password" className="text-sm">Password Protection (Optional)</Label>
          <Input
            id="password"
            type="password"
            placeholder="Leave empty for public access"
            value={linkSettings.password}
            onChange={(e) => 
              setLinkSettings(prev => ({ ...prev, password: e.target.value }))
            }
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="expires" className="text-sm">Link Expires</Label>
          <select
            id="expires"
            value={linkSettings.expires}
            onChange={(e) => 
              setLinkSettings(prev => ({ ...prev, expires: e.target.value }))
            }
            className="w-full px-3 py-2 border border-input bg-background rounded-md text-sm"
          >
            <option value="1day">1 Day</option>
            <option value="7days">7 Days</option>
            <option value="30days">30 Days</option>
            <option value="never">Never</option>
          </select>
        </div>
      </div>

      {/* Generate Button */}
      <Button 
        onClick={handleGenerateLink} 
        disabled={disabled || isGenerating}
        className="w-full"
        size="sm"
      >
        {isGenerating ? (
          <>
            <Clock className="h-4 w-4 mr-2 animate-spin" />
            Generating Link...
          </>
        ) : (
          <>
            <Globe className="h-4 w-4 mr-2" />
            Generate Public Link
          </>
        )}
      </Button>

      {/* Generated Link */}
      {shareableLink && (
        <Card>
          <CardContent className="p-3 space-y-3">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-green-500" />
              <span className="text-sm font-medium">Shareable Link Created</span>
              <Badge variant="default" className="text-xs">
                Expires in {getExpiryText(linkSettings.expires)}
              </Badge>
            </div>
            
            <div className="flex gap-2">
              <Input
                value={shareableLink}
                readOnly
                className="bg-muted/50 text-xs"
              />
              <Button
                onClick={copyToClipboard}
                size="sm"
                variant="outline"
              >
                <Copy className="h-3 w-3" />
              </Button>
              <Button
                onClick={openLink}
                size="sm"
                variant="outline"
              >
                <ExternalLink className="h-3 w-3" />
              </Button>
            </div>
            
            <div className="text-xs text-muted-foreground space-y-1">
              <div>• {linkSettings.password ? 'Password protected' : 'Public access'}</div>
              <div>• Downloads {linkSettings.allowDownloads ? 'enabled' : 'disabled'}</div>
              <div>• Comments {linkSettings.showComments ? 'visible' : 'hidden'}</div>
              <div>• Analytics {linkSettings.analytics ? 'enabled' : 'disabled'}</div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Development Info */}
      <div className="text-xs text-muted-foreground bg-accent/10 p-2 rounded">
        <div className="flex items-center gap-1 mb-1">
          <Info className="h-3 w-3" />
          <strong>Supabase Storage Integration:</strong>
        </div>
        <div className="space-y-1">
          <div>• Configure public storage bucket</div>
          <div>• Set up RLS policies for shared layouts</div>
          <div>• Implement analytics tracking</div>
          <div>• Add password protection middleware</div>
        </div>
      </div>
    </div>
  );
};