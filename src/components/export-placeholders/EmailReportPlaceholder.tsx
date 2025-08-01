import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Mail, Plus, X, Info, Send } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface EmailReportPlaceholderProps {
  projectId: string;
  projectName: string;
  disabled?: boolean;
}

export const EmailReportPlaceholder: React.FC<EmailReportPlaceholderProps> = ({
  projectId,
  projectName,
  disabled = false
}) => {
  const { toast } = useToast();
  const [emailList, setEmailList] = useState<string[]>(['']);
  const [subject, setSubject] = useState(`Layout Report: ${projectName}`);
  const [message, setMessage] = useState(`Please find the attached layout report for ${projectName}.\n\nBest regards`);
  const [attachments, setAttachments] = useState({
    pdfReport: true,
    svgLayout: false,
    csvLotList: false
  });

  // Implement email functionality using Supabase Edge Function with Resend
  // Edge Function: send-layout-report
  // Required: RESEND_API_KEY in Supabase secrets
  const handleEmailReportClick = async () => {
    const validEmails = emailList.filter(email => email.trim() && email.includes('@'));
    
    console.log('Email Report initiated for project:', projectId);
    console.log('Recipients:', validEmails);
    console.log('Subject:', subject);
    console.log('Attachments:', attachments);
    
    if (validEmails.length === 0) {
      toast({
        title: "No Valid Emails",
        description: "Please add at least one valid email address",
        variant: "destructive"
      });
      return;
    }

    try {
      // Call the Supabase Edge Function (when implemented)
      // const { data, error } = await supabase.functions.invoke('send-layout-report', {
      //   body: {
      //     projectId,
      //     recipients: validEmails,
      //     subject,
      //     message,
      //     attachments,
      //     projectName
      //   }
      // });

      toast({
        title: "Email Feature (Ready for Implementation)",
        description: `Email reports to ${validEmails.length} recipient(s) - Edge function created, needs RESEND_API_KEY.`,
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Email Send Failed",
        description: "Unable to send email report",
        variant: "destructive"
      });
    }
  };

  const addEmailField = () => {
    setEmailList([...emailList, '']);
  };

  const removeEmailField = (index: number) => {
    setEmailList(emailList.filter((_, i) => i !== index));
  };

  const updateEmail = (index: number, value: string) => {
    const updated = [...emailList];
    updated[index] = value;
    setEmailList(updated);
  };

  const toggleAttachment = (attachment: keyof typeof attachments) => {
    setAttachments(prev => ({
      ...prev,
      [attachment]: !prev[attachment]
    }));
  };

  const selectedAttachments = Object.values(attachments).filter(Boolean).length;
  const validEmailCount = emailList.filter(email => email.trim() && email.includes('@')).length;

  return (
    <div className="p-4 border rounded-lg space-y-4 bg-muted/20">
      <div className="flex items-center gap-2">
        <Mail className="h-5 w-5 text-green-500" />
        <span className="font-medium">Email Layout Report</span>
        <Badge variant="secondary">Coming Soon</Badge>
      </div>
      
      <p className="text-sm text-muted-foreground">
        Send layout reports directly to stakeholders, clients, and team members
      </p>

      {/* Email Recipients */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Recipients</Label>
        {emailList.map((email, index) => (
          <div key={index} className="flex gap-2">
            <Input
              type="email"
              placeholder="email@example.com"
              value={email}
              onChange={(e) => updateEmail(index, e.target.value)}
              className="flex-1"
            />
            {emailList.length > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => removeEmailField(index)}
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addEmailField}
          className="w-full"
        >
          <Plus className="h-3 w-3 mr-1" />
          Add Email
        </Button>
      </div>

      {/* Subject */}
      <div className="space-y-2">
        <Label htmlFor="email-subject" className="text-sm font-medium">Subject</Label>
        <Input
          id="email-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Email subject"
        />
      </div>

      {/* Message */}
      <div className="space-y-2">
        <Label htmlFor="email-message" className="text-sm font-medium">Message</Label>
        <Textarea
          id="email-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Email message"
          rows={3}
        />
      </div>

      {/* Attachments */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Attachments</Label>
        <div className="space-y-2">
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="pdf-report"
              checked={attachments.pdfReport}
              onCheckedChange={() => toggleAttachment('pdfReport')}
            />
            <Label htmlFor="pdf-report" className="text-sm">
              PDF Report (~3-5 MB)
            </Label>
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="svg-layout"
              checked={attachments.svgLayout}
              onCheckedChange={() => toggleAttachment('svgLayout')}
            />
            <Label htmlFor="svg-layout" className="text-sm">
              SVG Layout File (~200 KB)
            </Label>
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="csv-lot-list"
              checked={attachments.csvLotList}
              onCheckedChange={() => toggleAttachment('csvLotList')}
            />
            <Label htmlFor="csv-lot-list" className="text-sm">
              Lot List CSV (~10 KB)
            </Label>
          </div>
        </div>
      </div>

      {/* Send Button */}
      <Button 
        onClick={handleEmailReportClick} 
        disabled={disabled || validEmailCount === 0}
        className="w-full"
        size="sm"
      >
        <Send className="h-4 w-4 mr-2" />
        Send Email ({validEmailCount} recipients, {selectedAttachments} attachments)
      </Button>
      
      {/* Development Info */}
      <div className="text-xs text-muted-foreground bg-accent/10 p-2 rounded">
        <div className="flex items-center gap-1 mb-1">
          <Info className="h-3 w-3" />
          <strong>Resend Integration Required:</strong>
        </div>
        <div className="space-y-1">
          <div>1. Sign up at resend.com</div>
          <div>2. Validate domain at resend.com/domains</div>
          <div>3. Add RESEND_API_KEY to Supabase secrets</div>
          <div>4. Deploy send-layout-report edge function</div>
        </div>
      </div>
    </div>
  );
};