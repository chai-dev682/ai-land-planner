import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.53.0';

const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabase = createClient(supabaseUrl, supabaseServiceKey);

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { fileUrl, projectId } = await req.json();
    
    console.log('Starting analysis for project:', projectId, 'file:', fileUrl);

    if (!openAIApiKey) {
      console.log('OpenAI API key not configured - skipping AI analysis');
      return new Response(JSON.stringify({ 
        success: true, 
        analysis: null,
        message: 'AI analysis is currently unavailable. Please configure OpenAI API key.' 
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Download the file to get base64 data
    const fileResponse = await fetch(fileUrl);
    
    if (!fileResponse.ok) {
      throw new Error(`Failed to download file: ${fileResponse.status} ${fileResponse.statusText}`);
    }
    
    const fileBuffer = await fileResponse.arrayBuffer();
    
    // Convert to base64 more efficiently for large files
    const uint8Array = new Uint8Array(fileBuffer);
    let binaryString = '';
    const chunkSize = 8192; // Process in chunks to avoid stack overflow
    
    for (let i = 0; i < uint8Array.length; i += chunkSize) {
      const chunk = uint8Array.slice(i, i + chunkSize);
      binaryString += String.fromCharCode.apply(null, Array.from(chunk));
    }
    
    const base64Data = btoa(binaryString);
    const mimeType = fileResponse.headers.get('content-type') || 'application/pdf';

    const analysisPrompt = `Analyze this survey document and extract the following information in JSON format:

{
  "buildableArea": {
    "totalAcres": number,
    "constraints": ["constraint1", "constraint2"],
    "boundaries": "description of property boundaries"
  },
  "slopes": {
    "averageSlope": number,
    "maxSlope": number,
    "slopeAreas": ["area descriptions with slope percentages"]
  },
  "buffers": {
    "waterBuffers": number,
    "roadBuffers": number,
    "utilityBuffers": number,
    "other": ["other buffer requirements"]
  },
  "elevation": {
    "highestPoint": number,
    "lowestPoint": number,
    "elevationChange": number,
    "floodZone": "flood zone designation if any"
  },
  "zoningRecommendations": {
    "minimumLotSize": number,
    "maxDensity": number,
    "suggestedSetbacks": {
      "front": number,
      "rear": number,
      "side": number
    },
    "recommendedInfrastructure": ["infrastructure recommendations"]
  },
  "additionalConstraints": ["any other important constraints or notes"]
}

Provide accurate measurements and realistic recommendations based on typical subdivision development practices. If specific values cannot be determined from the document, provide reasonable estimates based on visible features and standard practices.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4.1-2025-04-14',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: analysisPrompt },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${base64Data}`,
                  detail: 'high'
                }
              }
            ]
          }
        ],
        max_tokens: 2000,
        temperature: 0.1
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('OpenAI API error:', errorData);
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = await response.json();
    const analysisContent = data.choices[0].message.content;
    
    console.log('Raw AI response:', analysisContent);

    // Extract JSON from the response
    let analysisData;
    try {
      const jsonMatch = analysisContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysisData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      throw new Error('Failed to parse AI analysis results');
    }

    // Update the project with the analysis results
    const { error: updateError } = await supabase
      .from('projects')
      .update({
        layout_data: {
          ...analysisData,
          analysisDate: new Date().toISOString(),
          analysisSource: 'ai_vision'
        }
      })
      .eq('id', projectId);

    if (updateError) {
      console.error('Database update error:', updateError);
      throw new Error('Failed to save analysis results');
    }

    console.log('Analysis completed successfully for project:', projectId);

    return new Response(JSON.stringify({ 
      success: true, 
      analysis: analysisData 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in analyze-survey function:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Analysis failed' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});