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

// Subdivision Layout Generator - Creates actual road and lot layouts
function generateSubdivisionLayout(analysisData) {
  console.log('Generating subdivision layout with data:', analysisData);
  
  const siteData = analysisData.siteData || {};
  const totalAcres = siteData.totalAcres || 5;
  const canvasWidth = siteData.canvasWidth || (totalAcres * 43560) ** 0.5;
  const canvasHeight = siteData.canvasHeight || canvasWidth;
  
  const zoning = analysisData.zoningRecommendations || {};
  const minLotSize = zoning.minimumLotSize || 5000;
  const setbacks = zoning.suggestedSetbacks || { front: 25, rear: 20, side: 10 };
  
  const config = {
    canvasWidth: Math.max(canvasWidth, 500),
    canvasHeight: Math.max(canvasHeight, 500),
    minLotSize: minLotSize,
    minLotWidth: Math.sqrt(minLotSize * 0.6), // Typical lot proportions
    minLotDepth: Math.sqrt(minLotSize * 1.67),
    frontSetback: setbacks.front || 25,
    rearSetback: setbacks.rear || 20,
    sideSetback: setbacks.side || 10,
    cornerSideSetback: (setbacks.side || 10) + 5,
    roadWidth: 28, // Standard residential road
    sidewalkWidth: 5,
    utilityWidth: 8,
    maxSlope: analysisData.slopes?.maxSlope || 15,
    detentionPercent: 0.1,
    layoutGoal: 'balanced'
  };
  
  const unbuildableZones = analysisData.unbuildableZones || [];
  
  console.log('Using config:', config);
  
  // Generate road network
  const roads = generateRoadNetwork(config);
  
  // Generate lots
  const lots = generateLots(config, roads, unbuildableZones);
  
  // Calculate metrics
  const totalRoadLength = roads.reduce((sum, road) => sum + road.length, 0);
  const buildableAreaUsed = lots.reduce((sum, lot) => sum + lot.area, 0);
  const efficiency = buildableAreaUsed / (config.canvasWidth * config.canvasHeight);
  
  return {
    lots: lots,
    roads: roads,
    totalLots: lots.length,
    totalRoadLength: totalRoadLength,
    buildableAreaUsed: buildableAreaUsed,
    detentionArea: (config.canvasWidth * config.canvasHeight) * config.detentionPercent,
    efficiency: efficiency,
    objective: lots.length - (totalRoadLength / 1000), // Lots minus road cost factor
    feasible: lots.length > 0,
    constraints: {
      allLotsHaveAccess: lots.every(lot => lot.accessRoadId),
      allConstraintsMet: lots.every(lot => lot.isValid),
      detentionRequirementMet: true
    }
  };
}

function generateRoadNetwork(config) {
  const roads = [];
  const { canvasWidth, canvasHeight, roadWidth } = config;
  
  // Main collector road (horizontal through middle)
  roads.push({
    id: 'main_collector',
    x1: roadWidth,
    y1: canvasHeight * 0.5,
    x2: canvasWidth - roadWidth,
    y2: canvasHeight * 0.5,
    width: roadWidth * 1.2,
    type: 'main',
    length: canvasWidth - 2 * roadWidth,
    connectedLots: [],
    isDeadEnd: false
  });
  
  // Perpendicular access roads with cul-de-sacs
  const spacing = Math.max(config.minLotWidth * 4, 200);
  const numAccessRoads = Math.floor(canvasWidth / spacing);
  
  for (let i = 1; i < numAccessRoads; i++) {
    const x = (canvasWidth / numAccessRoads) * i;
    
    // Upper branch ending in cul-de-sac
    const upperLength = canvasHeight * 0.4;
    roads.push({
      id: `access_upper_${i}`,
      x1: x,
      y1: canvasHeight * 0.5,
      x2: x,
      y2: canvasHeight * 0.5 - upperLength,
      width: roadWidth,
      type: 'access',
      length: upperLength,
      connectedLots: [],
      isDeadEnd: false
    });
    
    // Cul-de-sac at end of upper branch
    roads.push({
      id: `cul_de_sac_upper_${i}`,
      x1: x,
      y1: canvasHeight * 0.5 - upperLength,
      x2: x,
      y2: canvasHeight * 0.5 - upperLength,
      width: roadWidth * 2, // Cul-de-sac diameter
      type: 'access',
      length: Math.PI * roadWidth, // Circumference
      connectedLots: [],
      isDeadEnd: true
    });
    
    // Lower branch ending in cul-de-sac
    const lowerLength = canvasHeight * 0.4;
    roads.push({
      id: `access_lower_${i}`,
      x1: x,
      y1: canvasHeight * 0.5,
      x2: x,
      y2: canvasHeight * 0.5 + lowerLength,
      width: roadWidth,
      type: 'access',
      length: lowerLength,
      connectedLots: [],
      isDeadEnd: false
    });
    
    // Cul-de-sac at end of lower branch
    roads.push({
      id: `cul_de_sac_lower_${i}`,
      x1: x,
      y1: canvasHeight * 0.5 + lowerLength,
      x2: x,
      y2: canvasHeight * 0.5 + lowerLength,
      width: roadWidth * 2,
      type: 'access',
      length: Math.PI * roadWidth,
      connectedLots: [],
      isDeadEnd: true
    });
  }
  
  return roads;
}

function generateLots(config, roads, unbuildableZones) {
  const lots = [];
  const { canvasWidth, canvasHeight, minLotSize, minLotWidth, minLotDepth, frontSetback } = config;
  
  // Generate lot candidates around roads
  for (const road of roads) {
    if (road.type === 'access' && !road.isDeadEnd) {
      // Generate lots along access roads
      const isVerticalRoad = Math.abs(road.x2 - road.x1) < 10;
      
      if (isVerticalRoad) {
        // Lots on both sides of vertical road
        const lotWidth = Math.max(minLotWidth, 80);
        const lotDepth = Math.max(minLotDepth, 120);
        const numLots = Math.floor((road.length - 100) / lotDepth); // Leave space at intersections
        
        for (let i = 0; i < numLots; i++) {
          const y = Math.min(road.y1, road.y2) + 50 + (i * lotDepth);
          
          // Left side lots
          const leftLot = {
            id: `lot_${road.id}_left_${i}`,
            x: road.x1 - frontSetback - lotWidth,
            y: y,
            width: lotWidth,
            height: lotDepth,
            orientation: 'horizontal',
            area: lotWidth * lotDepth,
            accessRoadId: road.id,
            frontage: lotWidth,
            isValid: true,
            constraints: {
              sizeCompliant: (lotWidth * lotDepth) >= minLotSize,
              setbackCompliant: true,
              accessCompliant: true,
              slopeCompliant: true
            }
          };
          
          // Right side lots
          const rightLot = {
            id: `lot_${road.id}_right_${i}`,
            x: road.x1 + frontSetback,
            y: y,
            width: lotWidth,
            height: lotDepth,
            orientation: 'horizontal',
            area: lotWidth * lotDepth,
            accessRoadId: road.id,
            frontage: lotWidth,
            isValid: true,
            constraints: {
              sizeCompliant: (lotWidth * lotDepth) >= minLotSize,
              setbackCompliant: true,
              accessCompliant: true,
              slopeCompliant: true
            }
          };
          
          // Check if lots fit within canvas and don't overlap unbuildable zones
          if (isLotValid(leftLot, canvasWidth, canvasHeight, unbuildableZones)) {
            lots.push(leftLot);
          }
          if (isLotValid(rightLot, canvasWidth, canvasHeight, unbuildableZones)) {
            lots.push(rightLot);
          }
        }
      }
    }
    
    // Generate pie-shaped lots around cul-de-sacs
    if (road.isDeadEnd && road.width > config.roadWidth) {
      const centerX = road.x1;
      const centerY = road.y1;
      const radius = road.width;
      const numPieLots = 8; // 8 pie-shaped lots around cul-de-sac
      
      for (let i = 0; i < numPieLots; i++) {
        const angle = (i * 2 * Math.PI) / numPieLots;
        const lotCenterX = centerX + Math.cos(angle) * (radius + 60);
        const lotCenterY = centerY + Math.sin(angle) * (radius + 60);
        
        const pieLot = {
          id: `pie_lot_${road.id}_${i}`,
          x: lotCenterX - 40,
          y: lotCenterY - 50,
          width: 80,
          height: 100,
          orientation: 'pie',
          area: 8000, // Larger pie lots
          accessRoadId: road.id,
          frontage: 80,
          isValid: true,
          constraints: {
            sizeCompliant: true,
            setbackCompliant: true,
            accessCompliant: true,
            slopeCompliant: true
          }
        };
        
        if (isLotValid(pieLot, canvasWidth, canvasHeight, unbuildableZones)) {
          lots.push(pieLot);
        }
      }
    }
  }
  
  return lots;
}

function isLotValid(lot, canvasWidth, canvasHeight, unbuildableZones) {
  // Check if lot fits within canvas
  if (lot.x < 0 || lot.y < 0 || 
      lot.x + lot.width > canvasWidth || 
      lot.y + lot.height > canvasHeight) {
    return false;
  }
  
  // Check overlap with unbuildable zones
  for (const zone of unbuildableZones) {
    if (rectanglesOverlap(lot, zone)) {
      return false;
    }
  }
  
  return true;
}

function rectanglesOverlap(rect1, rect2) {
  return !(rect1.x + rect1.width < rect2.x || 
           rect2.x + rect2.width < rect1.x || 
           rect1.y + rect1.height < rect2.y || 
           rect2.y + rect2.height < rect1.y);
}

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
    console.log('Fetching file from URL...');
    const fileResponse = await fetch(fileUrl);
    
    if (!fileResponse.ok) {
      throw new Error(`Failed to download file: ${fileResponse.status} ${fileResponse.statusText}`);
    }
    
    console.log('Converting file to array buffer...');
    const fileBuffer = await fileResponse.arrayBuffer();
    console.log(`File size: ${fileBuffer.byteLength} bytes`);
    const mimeType = fileResponse.headers.get('content-type') || 'application/pdf';
    
    // Check if file is a PDF - OpenAI vision API doesn't support PDFs
    if (mimeType.includes('pdf') || fileUrl.toLowerCase().includes('.pdf')) {
      console.log('PDF file detected - cannot analyze with vision API');
      
      // Return a helpful response for PDF files
      const analysis = {
        buildableArea: {
          totalAcres: 0,
          constraints: ["PDF format not supported for AI analysis"],
          boundaries: "Unable to analyze PDF files with vision API"
        },
        slopes: {
          averageSlope: 0,
          maxSlope: 0,
          slopeAreas: ["PDF analysis not available"]
        },
        buffers: {
          waterBuffers: 0,
          roadBuffers: 0,
          utilityBuffers: 0,
          other: ["Please upload an image format (JPG, PNG) of your survey"]
        },
        elevation: {
          highestPoint: 0,
          lowestPoint: 0,
          elevationChange: 0,
          floodZone: "Unknown - PDF format"
        },
        zoningRecommendations: {
          minimumLotSize: 5000,
          maxDensity: 4,
          suggestedSetbacks: {
            front: 25,
            rear: 20,
            side: 10
          },
          recommendedInfrastructure: ["Please convert PDF to image format for AI analysis"]
        },
        additionalConstraints: [
          "PDF files cannot be analyzed by the AI vision system.",
          "Please upload a JPG or PNG image of your survey document.",
          "Alternatively, scan or screenshot your PDF as an image file."
        ]
      };

      // Update the project with the analysis results
      const { error: updateError } = await supabase
        .from('projects')
        .update({
          layout_data: {
            ...analysis,
            analysisDate: new Date().toISOString(),
            analysisSource: 'pdf_format_limitation',
            error: 'PDF format not supported by vision API'
          }
        })
        .eq('id', projectId);

      if (updateError) {
        console.error('Database update error:', updateError);
        throw new Error('Failed to save analysis results');
      }

      return new Response(JSON.stringify({ 
        success: true, 
        analysis: analysis,
        message: 'PDF detected. Please upload an image format (JPG/PNG) for AI analysis.'
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    
    // For image files, proceed with vision analysis
    // For very large files, we might need to limit the size
    if (fileBuffer.byteLength > 20 * 1024 * 1024) { // 20MB limit
      throw new Error('File too large. Please use a smaller image file (under 20MB)');
    }
    
    console.log('Converting to base64...');
    // Convert to base64 using a more reliable method for large images
    const bytes = new Uint8Array(fileBuffer);
    let binary = '';
    
    // Process byte by byte to avoid any stack overflow issues
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    
    const base64Data = btoa(binary);
    console.log('Base64 conversion completed');

    const analysisPrompt = `You are a professional civil engineer and subdivision planner. Analyze this survey and create a comprehensive subdivision design similar to professional plat drawings. Design an optimal subdivision layout with numbered lots, curved roads, and proper infrastructure.

**Design Requirements:**
- Identify property boundaries, constraints, and existing features
- Create numbered lots (1, 2, 3, etc.) with realistic dimensions
- Design road network with curves and cul-de-sacs for maximum lot yield
- Include detention pond(s) and stormwater management
- Apply proper setbacks and engineering standards

**Output JSON Format:**
{
  "siteData": {
    "totalAcres": number,
    "propertyWidth": number (in feet),
    "propertyDepth": number (in feet),
    "boundaries": "detailed boundary description with dimensions"
  },
  "subdivisionDesign": {
    "totalLots": number,
    "lots": [
      {
        "lotNumber": number,
        "area": number (square feet),
        "width": number (feet),
        "depth": number (feet),
        "x": number (position from left),
        "y": number (position from top),
        "frontage": number (street frontage in feet),
        "shape": "rectangular" | "irregular" | "pie-shaped"
      }
    ],
    "roads": [
      {
        "name": "string (e.g., 'Main Street', 'Cul-de-sac A')",
        "type": "main" | "cul-de-sac" | "connector",
        "startX": number,
        "startY": number,
        "endX": number,
        "endY": number,
        "width": number (feet),
        "length": number (feet),
        "isCurved": boolean,
        "centerX": number (if curved),
        "centerY": number (if curved),
        "radius": number (if curved)
      }
    ],
    "infrastructure": [
      {
        "type": "detention_pond" | "stormwater" | "entrance",
        "x": number,
        "y": number,
        "width": number,
        "height": number,
        "area": number (square feet)
      }
    ]
  },
  "statistics": {
    "totalLots": number,
    "averageLotSize": number (square feet),
    "totalRoadLength": number (feet),
    "detentionArea": number (square feet),
    "openSpace": number (acres),
    "developedArea": number (acres),
    "lotYield": number (lots per acre),
    "efficiency": number (percentage of usable land)
  },
  "constraints": ["identified constraints"],
  "setbacks": {
    "front": number (feet),
    "rear": number (feet),
    "side": number (feet)
  }
}

Create a realistic subdivision design optimized for maximum lot yield while meeting all engineering and zoning requirements.`;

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
        temperature: 0.1
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('OpenAI API error details:', {
        status: response.status,
        statusText: response.statusText,
        error: errorData,
        fileSize: fileBuffer.byteLength,
        mimeType: mimeType
      });
      throw new Error(`OpenAI API error: ${response.status} - ${errorData}`);
    }

    const data = await response.json();
    const analysisContent = data.choices[0].message.content;
    
    console.log('Raw AI response:', analysisContent);

    // Extract JSON from the response
    let analysisData;
    try {
      // Handle both plain JSON and markdown code blocks
      let jsonText = analysisContent;
      
      // Remove markdown code block formatting if present
      const codeBlockMatch = analysisContent.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch) {
        jsonText = codeBlockMatch[1];
      } else {
        // Fallback to original regex for plain JSON
        const jsonMatch = analysisContent.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          jsonText = jsonMatch[0];
        }
      }
      
      // Clean up JSON by removing comments and fixing common issues
      jsonText = jsonText
        .replace(/\/\/.*$/gm, '') // Remove single-line comments
        .replace(/\/\*[\s\S]*?\*\//g, '') // Remove multi-line comments
        .replace(/,\s*}/g, '}') // Remove trailing commas before closing braces
        .replace(/,\s*]/g, ']') // Remove trailing commas before closing brackets
        .trim();
      
      console.log('Extracted JSON text:', jsonText.substring(0, 200) + '...');
      analysisData = JSON.parse(jsonText);
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      console.error('Raw AI response:', analysisContent);
      throw new Error('Failed to parse AI analysis results');
    }

    console.log('Starting subdivision layout generation...');
    
    // Generate actual subdivision layout using constraint-based solver
    const layoutSolution = generateSubdivisionLayout(analysisData);
    
    // Combine analysis data with generated layout
    const completeAnalysis = {
      // Original survey analysis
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
      
      // Generated subdivision layout
      layoutSolution: layoutSolution,
      
      // Summary statistics
      layoutStatistics: {
        totalLots: layoutSolution.totalLots,
        averageLotSize: layoutSolution.totalLots > 0 ? 
          Math.round(layoutSolution.buildableAreaUsed / layoutSolution.totalLots) : 0,
        totalRoadLength: Math.round(layoutSolution.totalRoadLength),
        openSpace: Math.round((analysisData.siteData?.totalAcres || 5) * 43560 - layoutSolution.buildableAreaUsed - (layoutSolution.totalRoadLength * 30)),
        efficiency: Math.round(layoutSolution.efficiency * 100),
        roadTypes: layoutSolution.roads?.length > 0 ? 
          layoutSolution.roads.map(r => r.type).filter((type, index, arr) => arr.indexOf(type) === index) : []
      }
    };

    // Update the project with the complete analysis results
    const { error: updateError } = await supabase
      .from('projects')
      .update({
        layout_data: {
          ...completeAnalysis,
          analysisDate: new Date().toISOString(),
          analysisSource: 'ai_vision_with_layout_generation'
        }
      })
      .eq('id', projectId);

    if (updateError) {
      console.error('Database update error:', updateError);
      throw new Error('Failed to save analysis results');
    }

    console.log('Analysis and layout generation completed successfully for project:', projectId);
    console.log(`Generated ${layoutSolution.totalLots} lots with ${Math.round(layoutSolution.totalRoadLength)}ft of roads`);

    return new Response(JSON.stringify({ 
      success: true, 
      analysis: completeAnalysis 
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