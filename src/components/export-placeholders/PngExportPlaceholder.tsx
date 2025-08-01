import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileImage, Info } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface PngExportPlaceholderProps {
  projectId: string;
  projectName: string;
  disabled?: boolean;
}

export const PngExportPlaceholder: React.FC<PngExportPlaceholderProps> = ({
  projectId,
  projectName,
  disabled = false
}) => {
  const { toast } = useToast();

  // TODO: Implement PNG export using html2canvas
  // Required: npm install html2canvas @types/html2canvas
  const handlePngExportClick = async () => {
    console.log('PNG Export initiated for project:', projectId);
    
    // Mock implementation - Future enhancement
    // const html2canvas = await import('html2canvas');
    // const svgElement = document.getElementById('layout-svg');
    // if (svgElement) {
    //   const canvas = await html2canvas.default(svgElement);
    //   const link = document.createElement('a');
    //   link.download = `layout-${projectId}.png`;
    //   link.href = canvas.toDataURL();
    //   link.click();
    // }

    toast({
      title: "PNG Export (Coming Soon)",
      description: "High-resolution PNG export will be available in the next update. SVG export is available now.",
      variant: "default"
    });
  };

  return (
    <div className="p-4 border rounded-lg space-y-3 bg-muted/20">
      <div className="flex items-center gap-2">
        <FileImage className="h-5 w-5 text-blue-500" />
        <span className="font-medium">PNG Image Export</span>
        <Badge variant="secondary">Coming Soon</Badge>
      </div>
      
      <p className="text-sm text-muted-foreground">
        High-resolution raster image (1920x1080), perfect for presentations, reports, and sharing on social media
      </p>
      
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Info className="h-3 w-3" />
          <span>Requires html2canvas library integration</span>
        </div>
        
        <div className="text-xs text-muted-foreground space-y-1">
          <div>• Resolution: 1920x1080 (HD)</div>
          <div>• Format: PNG with transparency</div>
          <div>• Quality: 300 DPI for print</div>
          <div>• File size: ~2-5 MB</div>
        </div>
      </div>

      <Button 
        onClick={handlePngExportClick} 
        disabled={disabled}
        variant="outline"
        className="w-full"
        size="sm"
      >
        <FileImage className="h-4 w-4 mr-2" />
        Export as PNG (Preview)
      </Button>
      
      <div className="text-xs text-muted-foreground bg-accent/10 p-2 rounded">
        <strong>Development Status:</strong> Ready for html2canvas integration. 
        Will capture the entire layout with annotations and styling.
      </div>
    </div>
  );
};