import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Question {
  id: string;
  prompt: string;
  userResponse: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      throw new Error('OpenAI API key not configured');
    }

    const { projectId, surveyFileUrl, userResponses, questions } = await req.json();

    if (!projectId || !surveyFileUrl || !questions) {
      throw new Error('Missing required parameters');
    }

    console.log('Analyzing site features for project:', projectId);

    // Prepare the analysis prompt
    const systemPrompt = `You are an expert land development consultant and urban planner. 
    Analyze the provided survey information and user observations to provide detailed insights about 
    the property's development potential. Focus on practical, actionable recommendations for 
    subdivision layout planning.

    Return your response as a JSON object with the following structure:
    {
      "naturalFeatures": "Description of natural features and their development implications",
      "environmentalConstraints": "Environmental constraints and regulatory considerations", 
      "developmentZones": "Recommended areas for development clustering and reasoning",
      "roadAccess": "Optimal road access points and circulation recommendations",
      "recommendations": "Overall development strategy and key recommendations"
    }`;

    const userPrompt = `Please analyze this development site based on the following information:

    Survey File: ${surveyFileUrl}
    
    User Observations:
    ${questions.map((q: Question) => `
    ${q.prompt}
    User Response: ${q.userResponse || 'No specific observations provided'}
    `).join('\n')}

    Please provide a comprehensive analysis considering topography, environmental factors, 
    access patterns, and optimal development strategies. Focus on practical recommendations 
    for subdivision layout planning.`;

    // Call OpenAI API
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.3,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('OpenAI API error:', error);
      throw new Error(`OpenAI API error: ${response.status} ${error}`);
    }

    const data = await response.json();
    console.log('OpenAI response received');

    let analysis;
    try {
      const content = data.choices[0].message.content;
      analysis = JSON.parse(content);
    } catch (parseError) {
      console.error('Error parsing AI response:', parseError);
      // Fallback: create structured response from unstructured content
      const content = data.choices[0].message.content;
      analysis = {
        naturalFeatures: "AI analysis completed. Review the full response for natural feature details.",
        environmentalConstraints: "Environmental constraints identified. See full analysis.",
        developmentZones: "Development zones recommended. Review complete analysis.",
        roadAccess: "Road access recommendations provided. See full analysis.",
        recommendations: content
      };
    }

    console.log('Site analysis completed successfully');

    return new Response(JSON.stringify({ 
      success: true,
      analysis 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in analyze-site-features function:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Failed to analyze site features' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});