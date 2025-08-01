import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PngExportPlaceholder } from '@/components/export-placeholders/PngExportPlaceholder';
import { PdfExportPlaceholder } from '@/components/export-placeholders/PdfExportPlaceholder';
import { EmailReportPlaceholder } from '@/components/export-placeholders/EmailReportPlaceholder';
import { ShareableLinkPlaceholder } from '@/components/export-placeholders/ShareableLinkPlaceholder';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  Download, 
  FileText, 
  Share2, 
  Mail,
  FileCode,
  BarChart3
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

  return (
    <div className="space-y-6">
      {/* Quick Export Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Quick Export
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Button 
              onClick={() => onExportLayout('svg')} 
              disabled={loading}
              variant="outline"
              className="h-16 flex flex-col gap-1"
            >
              <FileCode className="h-5 w-5" />
              <span className="text-xs">SVG</span>
              <Badge variant="default" className="text-xs">Ready</Badge>
            </Button>
            
            <Button 
              onClick={onExportAnnotatedSVG} 
              disabled={loading}
              variant="outline"
              className="h-16 flex flex-col gap-1"
            >
              <FileText className="h-5 w-5" />
              <span className="text-xs">Annotated</span>
              <Badge variant="default" className="text-xs">Ready</Badge>
            </Button>
            
            <Button 
              onClick={() => onExportLayout('png')} 
              disabled={true}
              variant="outline"
              className="h-16 flex flex-col gap-1"
            >
              <BarChart3 className="h-5 w-5" />
              <span className="text-xs">PNG</span>
              <Badge variant="secondary" className="text-xs">Soon</Badge>
            </Button>
            
            <Button 
              onClick={() => onExportLayout('pdf')} 
              disabled={true}
              variant="outline"
              className="h-16 flex flex-col gap-1"
            >
              <FileText className="h-5 w-5" />
              <span className="text-xs">PDF</span>
              <Badge variant="secondary" className="text-xs">Soon</Badge>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Export Options Tabs */}
      <Card>
        <CardHeader>
          <CardTitle>Export & Sharing Options</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="png" className="space-y-4">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="png" className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                PNG Export
              </TabsTrigger>
              <TabsTrigger value="pdf" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                PDF Report
              </TabsTrigger>
              <TabsTrigger value="share" className="flex items-center gap-2">
                <Share2 className="h-4 w-4" />
                Share Link
              </TabsTrigger>
              <TabsTrigger value="email" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email Report
              </TabsTrigger>
            </TabsList>

            <TabsContent value="png">
              <PngExportPlaceholder
                projectId={projectId}
                projectName={projectData?.name || 'Unnamed Project'}
                disabled={loading}
              />
            </TabsContent>

            <TabsContent value="pdf">
              <PdfExportPlaceholder
                projectId={projectId}
                projectName={projectData?.name || 'Unnamed Project'}
                analysisData={analysisData}
                disabled={loading}
              />
            </TabsContent>

            <TabsContent value="share">
              <ShareableLinkPlaceholder
                projectId={projectId}
                projectName={projectData?.name || 'Unnamed Project'}
                disabled={loading}
              />
            </TabsContent>

            <TabsContent value="email">
              <EmailReportPlaceholder
                projectId={projectId}
                projectName={projectData?.name || 'Unnamed Project'}
                disabled={loading}
              />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};