import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { 
  Download, 
  FileText, 
  Image, 
  Share2, 
  Copy,
  ExternalLink,
  FileImage,
  FileCode
} from 'lucide-react';

interface ExportTabProps {
  projectId: string;
  projectData: any;
  analysisData: any;
  shareableLink: string | null;
  isGeneratingLink: boolean;
  onExportLayout: (format: 'pdf' | 'png' | 'svg') => Promise<void>;
  onExportAnnotatedSVG: () => Promise<void>;
  onGenerateShareableLink: () => Promise<void>;
  loading: boolean;
}

export const ExportTab: React.FC<ExportTabProps> = ({
  projectId,
  projectData,
  analysisData,
  shareableLink,
  isGeneratingLink,
  onExportLayout,
  onExportAnnotatedSVG,
  onGenerateShareableLink,
  loading
}) => {
  const { toast } = useToast();

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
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
  };

  const openShareableLink = () => {
    if (shareableLink) {
      window.open(shareableLink, '_blank');
    }
  };

  return (
    <div className="space-y-6">
      {/* Export Formats */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Export Layout
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* SVG Export */}
            <div className="p-4 border rounded-lg space-y-3">
              <div className="flex items-center gap-2">
                <FileCode className="h-5 w-5 text-primary" />
                <span className="font-medium">SVG Vector</span>
                <Badge variant="default">Available</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Scalable vector format, perfect for presentations and further editing
              </p>
              <div className="space-y-2">
                <Button 
                  onClick={() => onExportLayout('svg')} 
                  disabled={loading}
                  className="w-full"
                  size="sm"
                >
                  <FileCode className="h-4 w-4 mr-2" />
                  Export SVG
                </Button>
                <Button 
                  onClick={onExportAnnotatedSVG} 
                  disabled={loading}
                  variant="outline"
                  className="w-full"
                  size="sm"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Annotated SVG
                </Button>
              </div>
            </div>

            {/* PNG Export */}
            <div className="p-4 border rounded-lg space-y-3">
              <div className="flex items-center gap-2">
                <FileImage className="h-5 w-5 text-muted-foreground" />
                <span className="font-medium">PNG Image</span>
                <Badge variant="secondary">Coming Soon</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                High-resolution raster image, ideal for reports and documentation
              </p>
              <Button 
                onClick={() => onExportLayout('png')} 
                disabled={loading}
                variant="outline"
                className="w-full"
                size="sm"
              >
                <Image className="h-4 w-4 mr-2" />
                Export PNG
              </Button>
            </div>

            {/* PDF Export */}
            <div className="p-4 border rounded-lg space-y-3">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-muted-foreground" />
                <span className="font-medium">PDF Report</span>
                <Badge variant="secondary">Coming Soon</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                Complete report with layout, metrics, and analysis
              </p>
              <Button 
                onClick={() => onExportLayout('pdf')} 
                disabled={loading}
                variant="outline"
                className="w-full"
                size="sm"
              >
                <FileText className="h-4 w-4 mr-2" />
                Export PDF
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sharing Options */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5" />
            Share Layout
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <Label htmlFor="project-name">Project Name</Label>
            <Input
              id="project-name"
              value={projectData?.name || 'Unnamed Project'}
              readOnly
              className="bg-muted/50"
            />
          </div>

          <div className="flex gap-2">
            <Button 
              onClick={onGenerateShareableLink}
              disabled={isGeneratingLink}
              className="flex-1"
            >
              {isGeneratingLink ? (
                <>Generating...</>
              ) : (
                <>
                  <Share2 className="h-4 w-4 mr-2" />
                  Generate Shareable Link
                </>
              )}
            </Button>
          </div>

          {shareableLink && (
            <div className="p-4 bg-muted/50 rounded-lg space-y-3">
              <Label>Shareable Link</Label>
              <div className="flex gap-2">
                <Input
                  value={shareableLink}
                  readOnly
                  className="bg-background"
                />
                <Button
                  onClick={() => copyToClipboard(shareableLink)}
                  size="sm"
                  variant="outline"
                >
                  <Copy className="h-4 w-4" />
                </Button>
                <Button
                  onClick={openShareableLink}
                  size="sm"
                  variant="outline"
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                This link allows others to view a read-only version of your layout
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Export Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Export Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="export-title">Export Title</Label>
              <Input
                id="export-title"
                placeholder="Custom title for exports"
                defaultValue={projectData?.name || ''}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="export-scale">Scale</Label>
              <Input
                id="export-scale"
                placeholder="1:1000"
                defaultValue="1:1000"
              />
            </div>
          </div>

          <div className="p-3 bg-accent/10 rounded-lg">
            <h4 className="font-medium mb-2">Export Notes</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• SVG exports maintain full vector quality</li>
              <li>• Annotated exports include project summary</li>
              <li>• Shared links are read-only and public</li>
              <li>• PDF and PNG exports coming in future updates</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};