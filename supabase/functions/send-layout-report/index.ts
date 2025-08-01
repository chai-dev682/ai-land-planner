import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import React from 'npm:react@18.3.1';
import { Resend } from "npm:resend@4.0.0";
import { renderAsync } from 'npm:@react-email/components@0.0.22';
import { LayoutReportEmail } from './_templates/layout-report.tsx';

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface LayoutReportRequest {
  projectId: string;
  recipients: string[];
  subject: string;
  message: string;
  attachments: {
    pdfReport: boolean;
    svgLayout: boolean;
    csvLotList: boolean;
  };
  projectName: string;
  layoutData?: any;
  summary?: any;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const {
      projectId,
      recipients,
      subject,
      message,
      attachments,
      projectName,
      layoutData,
      summary
    }: LayoutReportRequest = await req.json();

    // Generate HTML email from React template
    const html = await renderAsync(
      React.createElement(LayoutReportEmail, {
        projectName,
        projectId,
        message,
        layoutData,
        summary,
        attachments
      })
    );

    // TODO: Generate actual attachments based on layoutData
    const emailAttachments = [];
    
    if (attachments.pdfReport) {
      // TODO: Generate PDF report using jsPDF
      console.log('PDF report attachment requested - not yet implemented');
    }
    
    if (attachments.svgLayout) {
      // TODO: Generate SVG layout file
      console.log('SVG layout attachment requested - not yet implemented');
    }
    
    if (attachments.csvLotList) {
      // TODO: Generate CSV lot list
      console.log('CSV lot list attachment requested - not yet implemented');
    }

    const emailResponse = await resend.emails.send({
      from: "Layout Reports <reports@subdivisionplanner.dev>",
      to: recipients,
      subject,
      html,
      attachments: emailAttachments,
    });

    console.log("Layout report email sent successfully:", emailResponse);

    return new Response(JSON.stringify(emailResponse), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-layout-report function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);