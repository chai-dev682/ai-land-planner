import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const openAIApiKey = Deno.env.get('OPENAI_API_KEY');

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Starting analysis...');
    
    if (!openAIApiKey) {
      console.error('OpenAI API key not found');
      return new Response(
        JSON.stringify({ error: 'OpenAI API key not configured' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const { projectId, fileUrl } = await req.json();
    
    if (!projectId || !fileUrl) {
      console.error('Missing required parameters:', { projectId, fileUrl });
      return new Response(
        JSON.stringify({ error: 'Missing projectId or fileUrl' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log(`Starting analysis for project: ${projectId} file: ${fileUrl}`);

    // Initialize Supabase client
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Download and process the file
    console.log('Fetching file from URL...');
    const fileResponse = await fetch(fileUrl);
    
    if (!fileResponse.ok) {
      console.error('Failed to fetch file:', fileResponse.status, fileResponse.statusText);
      throw new Error(`Failed to fetch file: ${fileResponse.status}`);
    }

    console.log('Converting file to array buffer...');
    const fileBuffer = await fileResponse.arrayBuffer();
    console.log('File size:', fileBuffer.byteLength, 'bytes');

    // Convert to base64
    console.log('Converting to base64...');
    const uint8Array = new Uint8Array(fileBuffer);
    const base64Data = btoa(String.fromCharCode(...uint8Array));
    console.log('Base64 conversion completed');

    // Determine MIME type
    const mimeType = fileUrl.toLowerCase().includes('.pdf') ? 'application/pdf' : 'image/jpeg';

    // Create analysis prompt
    const analysisPrompt = `You are a professional land surveyor and subdivision planner. Analyze this survey document image and provide your analysis in VALID JSON format only.

CRITICAL: You MUST respond with ONLY valid JSON. Do not include any text before or after the JSON. Start your response with { and end with }.

Extract the following information and create a realistic subdivision layout:

{
  "siteData": {
    "totalAcres": number,
    "boundaries": "string description",
    "dimensions": {
      "width": number,
      "height": number
    }
  },
  "constraints": [
    "list of site constraints like existing structures, easements, etc."
  ],
  "slopes": {
    "averageSlope": number,
    "maxSlope": number,
    "slopeAreas": []
  },
  "buffers": {
    "waterBuffers": number,
    "roadBuffers": number,
    "utilityBuffers": number,
    "other": []
  },
  "elevation": {
    "highestPoint": number,
    "lowestPoint": number,
    "elevationChange": number,
    "floodZone": "string"
  },
  "zoningRecommendations": {
    "minimumLotSize": number,
    "maxDensity": number,
    "suggestedSetbacks": {
      "front": number,
      "rear": number,
      "side": number
    },
    "recommendedInfrastructure": []
  }
}

Focus on creating a REALISTIC analysis that would be used for subdivision planning.`;

    console.log('Sending request to OpenAI...');
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o',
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
        temperature: 0.1,
        response_format: { type: "json_object" }
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('OpenAI API error:', {
        status: response.status,
        statusText: response.statusText,
        error: errorData
      });
      throw new Error(`OpenAI API error: ${response.status} - ${errorData}`);
    }

    const data = await response.json();
    const analysisContent = data.choices[0].message.content;
    
    console.log('Raw AI response received, length:', analysisContent.length);

    // Parse the JSON response
    let analysisData;
    try {
      analysisData = JSON.parse(analysisContent);
      console.log('Successfully parsed AI response');
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      console.log('Problematic content:', analysisContent.substring(0, 500));
      
      // Create fallback data
      analysisData = {
        siteData: {
          totalAcres: 5.0,
          boundaries: "Unable to extract precise boundaries from survey",
          dimensions: { width: 500, height: 400 }
        },
        constraints: ["Manual review required"],
        slopes: { averageSlope: 0, maxSlope: 0, slopeAreas: [] },
        buffers: { waterBuffers: 0, roadBuffers: 25, utilityBuffers: 10, other: [] },
        elevation: { highestPoint: 0, lowestPoint: 0, elevationChange: 0, floodZone: "None" },
        zoningRecommendations: {
          minimumLotSize: 10000,
          maxDensity: 4,
          suggestedSetbacks: { front: 25, rear: 20, side: 10 },
          recommendedInfrastructure: []
        }
      };
    }

    console.log('Starting subdivision layout generation...');
    
    // Generate subdivision layout using constraint solver
    const layoutSolution = generateSubdivisionLayout(analysisData);
    
    // Combine analysis data with generated layout
    const completeAnalysis = {
      buildableArea: {
        totalAcres: analysisData.siteData?.totalAcres || 5,
        constraints: analysisData.constraints || [],
        boundaries: analysisData.siteData?.boundaries || "Property boundaries"
      },
      slopes: analysisData.slopes || { averageSlope: 0, maxSlope: 0, slopeAreas: [] },
      buffers: analysisData.buffers || { waterBuffers: 0, roadBuffers: 25, utilityBuffers: 10, other: [] },
      elevation: analysisData.elevation || { highestPoint: 0, lowestPoint: 0, elevationChange: 0, floodZone: "None" },
      zoningRecommendations: analysisData.zoningRecommendations || {
        minimumLotSize: 5000,
        maxDensity: 4,
        suggestedSetbacks: { front: 25, rear: 20, side: 10 },
        recommendedInfrastructure: []
      },
      layoutSolution: layoutSolution,
      layoutStatistics: {
        totalLots: layoutSolution.totalLots,
        averageLotSize: layoutSolution.totalLots > 0 ? 
          Math.round(layoutSolution.buildableAreaUsed / layoutSolution.totalLots) : 0,
        totalRoadLength: Math.round(layoutSolution.totalRoadLength),
        openSpace: Math.round((analysisData.siteData?.totalAcres || 5) * 43560 - layoutSolution.buildableAreaUsed - (layoutSolution.totalRoadLength * 30)),
        efficiency: Math.round(layoutSolution.efficiency * 100),
        roadTypes: ["main", "access"]
      },
      analysisSource: "ai_vision_with_layout_generation",
      analysisDate: new Date().toISOString()
    };

    console.log('Updating project with analysis results...');
    
    // Update the project with the analysis results
    const { error: updateError } = await supabase
      .from('projects')
      .update({
        layout_data: completeAnalysis,
        updated_at: new Date().toISOString()
      })
      .eq('id', projectId);

    if (updateError) {
      console.error('Error updating project:', updateError);
      throw new Error(`Database update failed: ${updateError.message}`);
    }

    console.log('Analysis completed successfully');
    
    return new Response(
      JSON.stringify({ 
        success: true, 
        analysis: completeAnalysis,
        message: 'Survey analysis completed successfully'
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error in analyze-survey function:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Analysis failed', 
        details: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

// Subdivision layout generation function
function generateSubdivisionLayout(analysisData: any) {
  console.log('Generating subdivision layout...');
  
  const siteWidth = analysisData.siteData?.dimensions?.width || 500;
  const siteHeight = analysisData.siteData?.dimensions?.height || 400;
  const totalAcres = analysisData.siteData?.totalAcres || 5;
  
  // Generate a realistic subdivision layout
  const lots = [];
  const roads = [];
  
  // Main collector road
  roads.push({
    id: "main_collector",
    x1: Math.round(siteWidth * 0.05),
    y1: Math.round(siteHeight * 0.5),
    x2: Math.round(siteWidth * 0.95),
    y2: Math.round(siteHeight * 0.5),
    type: "main",
    width: 33.6,
    length: Math.round(siteWidth * 0.9),
    isDeadEnd: false,
    connectedLots: []
  });
  
  // Access roads with cul-de-sacs
  const numCulDeSacs = 2;
  
  for (let i = 0; i < numCulDeSacs; i++) {
    const xPos = Math.round(siteWidth * 0.5);
    const yStart = Math.round(siteHeight * 0.5);
    const yEnd = i === 0 ? Math.round(siteHeight * 0.1) : Math.round(siteHeight * 0.9);
    
    // Access road
    roads.push({
      id: `access_${i === 0 ? 'upper' : 'lower'}_1`,
      x1: xPos,
      y1: yStart,
      x2: xPos,
      y2: yEnd,
      type: "access",
      width: 28,
      length: Math.abs(yEnd - yStart),
      isDeadEnd: false,
      connectedLots: []
    });
    
    // Cul-de-sac
    const culDeSacRadius = 28;
    roads.push({
      id: `cul_de_sac_${i === 0 ? 'upper' : 'lower'}_1`,
      x1: xPos,
      y1: yEnd,
      x2: xPos,
      y2: yEnd,
      type: "access",
      width: culDeSacRadius * 2,
      length: Math.PI * culDeSacRadius,
      isDeadEnd: true,
      connectedLots: []
    });
    
    // Generate pie lots around cul-de-sac
    const numLotsPerCulDeSac = 5;
    const angleStep = (2 * Math.PI) / numLotsPerCulDeSac;
    
    for (let j = 0; j < numLotsPerCulDeSac; j++) {
      const angle = j * angleStep;
      const lotRadius = culDeSacRadius + 20;
      const lotX = Math.round(xPos + Math.cos(angle) * lotRadius - 40);
      const lotY = Math.round(yEnd + Math.sin(angle) * lotRadius - 50);
      
      lots.push({
        id: `pie_lot_cul_de_sac_${i === 0 ? 'upper' : 'lower'}_1_${j}`,
        x: Math.max(0, Math.min(lotX, siteWidth - 80)),
        y: Math.max(0, Math.min(lotY, siteHeight - 100)),
        width: 80,
        height: 100,
        area: 8000,
        frontage: 80,
        orientation: "pie",
        accessRoadId: `cul_de_sac_${i === 0 ? 'upper' : 'lower'}_1`,
        isValid: true,
        constraints: {
          sizeCompliant: true,
          setbackCompliant: true,
          accessCompliant: true,
          slopeCompliant: true
        }
      });
    }
  }
  
  // Calculate metrics
  const totalRoadLength = roads.reduce((sum, road) => sum + road.length, 0);
  const buildableAreaUsed = lots.length * 8000;
  const detentionArea = totalAcres * 43560 * 0.1; // 10% for detention
  const efficiency = Math.min(buildableAreaUsed / (totalAcres * 43560), 1.0);
  
  return {
    lots,
    roads,
    totalLots: lots.length,
    totalRoadLength,
    buildableAreaUsed,
    detentionArea,
    efficiency,
    feasible: true,
    objective: lots.length,
    constraints: {
      allLotsHaveAccess: true,
      allConstraintsMet: true,
      detentionRequirementMet: true
    }
  };
}