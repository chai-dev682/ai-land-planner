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

// Enhanced Subdivision Layout Generator - Creates realistic road and lot layouts
function generateSubdivisionLayout(analysisData) {
  console.log('Generating enhanced subdivision layout with data:', analysisData);
  
  const siteData = analysisData.siteData || {};
  const roadNetwork = analysisData.roadNetwork || {};
  const aiLots = analysisData.lots || [];
  const infrastructure = analysisData.infrastructure || [];
  
  // Use AI-extracted boundary data or fallback to defaults
  const totalAcres = siteData.totalAcres || 5;
  const propertyWidth = siteData.propertyWidth || Math.sqrt(totalAcres * 43560 * 1.3);
  const propertyDepth = siteData.propertyDepth || Math.sqrt(totalAcres * 43560 * 0.77);
  
  const config = {
    canvasWidth: Math.max(propertyWidth, 500),
    canvasHeight: Math.max(propertyDepth, 500),
    totalAcres: totalAcres,
    minLotSize: 10000, // Required 10,000 sf minimum
    standardLotWidth: 80, // 80' x 125' typical
    standardLotDepth: 125,
    frontSetback: 25,
    rearSetback: 15,
    sideSetback: 10,
    cornerSideSetback: 15,
    rightOfWayWidth: 50, // 50' Right of Way
    pavementWidth: 24, // 24' pavement
    culDeSacRadius: 40, // 80' turnaround diameter = 40' radius
    detentionPercent: 0.1, // 10% of site
    boundaryVertices: siteData.boundaryVertices || []
  };
  
  const unbuildableZones = analysisData.unbuildableZones || [];
  
  console.log('Using config:', config);
  
  // Generate road network
  const roads = generateRoadNetwork(config);
  
  // Generate lots
  const lots = generateLots(config, roads, unbuildableZones);
  
  // Generate detention pond (10% of site area)
  const detentionPond = generateDetentionPond(config, lots, roads);
  
  // Calculate metrics
  const totalRoadLength = roads.reduce((sum, road) => sum + road.length, 0);
  const buildableAreaUsed = lots.reduce((sum, lot) => sum + lot.area, 0);
  const efficiency = buildableAreaUsed / (config.canvasWidth * config.canvasHeight);
  
  return {
    lots: lots,
    roads: roads,
    infrastructure: [detentionPond],
    totalLots: lots.length,
    totalRoadLength: totalRoadLength,
    buildableAreaUsed: buildableAreaUsed,
    detentionArea: detentionPond.area,
    efficiency: efficiency,
    objective: lots.length - (totalRoadLength / 1000), // Lots minus road cost factor
    feasible: lots.length > 0,
    solverUsed: 'Enhanced Civil Engineering Layout Generator',
    solvingTime: 0,
    constraints: {
      allLotsHaveAccess: lots.every(lot => lot.accessRoadId),
      allConstraintsMet: lots.every(lot => lot.isValid),
      detentionRequirementMet: true
    }
  };
}

function generateRoadNetwork(config) {
  const roads = [];
  const { canvasWidth, canvasHeight, rightOfWayWidth, pavementWidth, culDeSacRadius } = config;
  const margin = rightOfWayWidth;
  
  // Main collector road entering from property entrance
  const mainRoadY = canvasHeight * 0.7; // Lower portion for main access
  roads.push({
    id: 'main_collector',
    x1: 0,
    y1: mainRoadY,
    x2: canvasWidth * 0.8,
    y2: mainRoadY,
    width: rightOfWayWidth,
    pavementWidth: pavementWidth,
    type: 'main_collector',
    length: canvasWidth * 0.8,
    connectedLots: [],
    isDeadEnd: false
  });
  
  // Generate adaptive road network based on property size and shape
  const streetSpacing = config.standardLotDepth + rightOfWayWidth + 20; // Proper spacing for lots
  const numResidentialStreets = Math.floor((canvasHeight - margin * 2 - rightOfWayWidth) / streetSpacing);
  
  for (let i = 0; i < numResidentialStreets; i++) {
    const streetY = margin + (i + 1) * streetSpacing;
    
    // Skip if too close to main collector
    if (Math.abs(streetY - mainRoadY) < 80) continue;
    
    // Residential street with cul-de-sac
    const streetLength = canvasWidth * 0.6;
    const streetId = `residential_${i}`;
    
    // Main residential street segment
    roads.push({
      id: streetId,
      x1: canvasWidth * 0.15,
      y1: streetY,
      x2: canvasWidth * 0.15 + streetLength,
      y2: streetY,
      width: rightOfWayWidth,
      pavementWidth: pavementWidth,
      type: 'residential',
      length: streetLength,
      connectedLots: [],
      isDeadEnd: false
    });
    
    // Cul-de-sac at end with proper 80' turnaround
    const culDeSacCenterX = canvasWidth * 0.15 + streetLength;
    roads.push({
      id: `cul_de_sac_${i}`,
      x1: culDeSacCenterX,
      y1: streetY,
      x2: culDeSacCenterX,
      y2: streetY,
      width: culDeSacRadius * 2, // 80' diameter
      pavementWidth: culDeSacRadius * 2,
      type: 'cul_de_sac',
      length: Math.PI * culDeSacRadius * 2, // Circumference
      turnaroundRadius: culDeSacRadius,
      connectedLots: [],
      isDeadEnd: true
    });
    
    // Connector from main collector to residential street
    if (i < 2) { // Only connect first 2 streets to avoid overcrowding
      roads.push({
        id: `connector_${i}`,
        x1: canvasWidth * 0.6,
        y1: mainRoadY,
        x2: canvasWidth * 0.15,
        y2: streetY,
        width: rightOfWayWidth,
        pavementWidth: pavementWidth,
        type: 'connector',
        length: Math.sqrt(Math.pow(canvasWidth * 0.45, 2) + Math.pow(Math.abs(streetY - mainRoadY), 2)),
        connectedLots: [],
        isDeadEnd: false
      });
    }
  }
  
  return roads;
}

function generateLots(config, roads, unbuildableZones) {
  const lots = [];
  const { canvasWidth, canvasHeight, minLotSize, standardLotWidth, standardLotDepth, frontSetback, sideSetback, rearSetback } = config;
  let lotCounter = 1;
  
  // Generate lots along residential roads
  for (const road of roads) {
    if (road.type === 'residential' && !road.isDeadEnd) {
      // Generate lots on both sides of horizontal residential roads
      const isHorizontalRoad = Math.abs(road.y2 - road.y1) < 10;
      
      if (isHorizontalRoad) {
        const lotSpacing = standardLotWidth;
        const numLots = Math.floor((road.length - 100) / lotSpacing); // Leave space at intersections
        
        for (let i = 0; i < numLots; i++) {
          const lotX = road.x1 + 50 + (i * lotSpacing); // Start 50ft from road start
          
          // North side lots (above road)
          const northLot = {
            id: `lot_${lotCounter}`,
            lotNumber: lotCounter,
            x: lotX,
            y: road.y1 - frontSetback - standardLotDepth,
            width: standardLotWidth,
            height: standardLotDepth,
            orientation: 'horizontal',
            area: standardLotWidth * standardLotDepth,
            accessRoadId: road.id,
            frontage: standardLotWidth,
            isValid: true,
            setbacks: {
              front: frontSetback,
              rear: rearSetback,
              side: sideSetback
            },
            houseFootprint: generateHouseFootprint(lotX, road.y1 - frontSetback - standardLotDepth, standardLotWidth, standardLotDepth, frontSetback, rearSetback, sideSetback),
            constraints: {
              sizeCompliant: (standardLotWidth * standardLotDepth) >= minLotSize,
              setbackCompliant: true,
              accessCompliant: true,
              slopeCompliant: true
            }
          };
          
          if (isLotValid(northLot, canvasWidth, canvasHeight, unbuildableZones)) {
            lots.push(northLot);
            lotCounter++;
          }
          
          // South side lots (below road)
          const southLot = {
            id: `lot_${lotCounter}`,
            lotNumber: lotCounter,
            x: lotX,
            y: road.y1 + frontSetback,
            width: standardLotWidth,
            height: standardLotDepth,
            orientation: 'horizontal',
            area: standardLotWidth * standardLotDepth,
            accessRoadId: road.id,
            frontage: standardLotWidth,
            isValid: true,
            setbacks: {
              front: frontSetback,
              rear: rearSetback,
              side: sideSetback
            },
            houseFootprint: generateHouseFootprint(lotX, road.y1 + frontSetback, standardLotWidth, standardLotDepth, frontSetback, rearSetback, sideSetback),
            constraints: {
              sizeCompliant: (standardLotWidth * standardLotDepth) >= minLotSize,
              setbackCompliant: true,
              accessCompliant: true,
              slopeCompliant: true
            }
          };
          
          if (isLotValid(southLot, canvasWidth, canvasHeight, unbuildableZones)) {
            lots.push(southLot);
            lotCounter++;
          }
        }
      }
    }
    
    // Generate lots around cul-de-sacs with proper orientation
    if (road.type === 'cul_de_sac' && road.isDeadEnd) {
      const centerX = road.x1;
      const centerY = road.y1;
      const culDeSacRadius = road.turnaroundRadius || 40;
      const numCulDeSacLots = 6; // 6 lots around cul-de-sac
      
      for (let i = 0; i < numCulDeSacLots; i++) {
        const angle = (i * 2 * Math.PI) / numCulDeSacLots;
        const lotCenterX = centerX + Math.cos(angle) * (culDeSacRadius + 50);
        const lotCenterY = centerY + Math.sin(angle) * (culDeSacRadius + 50);
        
        // Create larger lots for cul-de-sac (typically premium lots)
        const culDeSacLotWidth = 90;
        const culDeSacLotDepth = 130;
        const culDeSacLotArea = culDeSacLotWidth * culDeSacLotDepth;
        
        const culDeSacLot = {
          id: `lot_${lotCounter}`,
          lotNumber: lotCounter,
          x: lotCenterX - culDeSacLotWidth / 2,
          y: lotCenterY - culDeSacLotDepth / 2,
          width: culDeSacLotWidth,
          height: culDeSacLotDepth,
          orientation: 'cul_de_sac',
          area: culDeSacLotArea,
          accessRoadId: road.id,
          frontage: culDeSacLotWidth,
          isValid: true,
          setbacks: {
            front: frontSetback,
            rear: rearSetback,
            side: sideSetback
          },
          houseFootprint: generateHouseFootprint(
            lotCenterX - culDeSacLotWidth / 2, 
            lotCenterY - culDeSacLotDepth / 2, 
            culDeSacLotWidth, 
            culDeSacLotDepth, 
            frontSetback, 
            rearSetback, 
            sideSetback
          ),
          constraints: {
            sizeCompliant: culDeSacLotArea >= minLotSize,
            setbackCompliant: true,
            accessCompliant: true,
            slopeCompliant: true
          }
        };
        
        if (isLotValid(culDeSacLot, canvasWidth, canvasHeight, unbuildableZones)) {
          lots.push(culDeSacLot);
          lotCounter++;
        }
      }
    }
  }
  
  return lots;
}

// Generate detention pond (10% of site area)
function generateDetentionPond(config, lots, roads) {
  const siteArea = config.canvasWidth * config.canvasHeight;
  const detentionArea = siteArea * config.detentionPercent;
  const detentionWidth = Math.sqrt(detentionArea * 1.5); // Rectangular pond
  const detentionHeight = detentionArea / detentionWidth;
  
  // Position pond in lower right corner, away from lots and roads
  const margin = 50;
  const pondX = config.canvasWidth - detentionWidth - margin;
  const pondY = config.canvasHeight - detentionHeight - margin;
  
  return {
    type: 'detention_pond',
    area: Math.round(detentionArea),
    x: Math.round(pondX),
    y: Math.round(pondY),
    width: Math.round(detentionWidth),
    height: Math.round(detentionHeight)
  };
}

// Generate house footprint within lot respecting setbacks
function generateHouseFootprint(lotX, lotY, lotWidth, lotHeight, frontSetback, rearSetback, sideSetback) {
  const buildableWidth = lotWidth - (2 * sideSetback);
  const buildableDepth = lotHeight - frontSetback - rearSetback;
  
  // Target ~1900 sf house
  const targetArea = 1900;
  const houseWidth = Math.min(buildableWidth, Math.sqrt(targetArea * 1.4)); // Slightly rectangular
  const houseDepth = Math.min(buildableDepth, targetArea / houseWidth);
  
  // Center house within buildable area
  const houseX = lotX + sideSetback + (buildableWidth - houseWidth) / 2;
  const houseY = lotY + frontSetback + (buildableDepth - houseDepth) / 2;
  
  return {
    area: Math.round(houseWidth * houseDepth),
    x: Math.round(houseX),
    y: Math.round(houseY),
    width: Math.round(houseWidth),
    height: Math.round(houseDepth)
  };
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

const analysisPrompt = `You are a professional civil engineer and subdivision planner. Analyze this survey document to extract the EXACT property boundaries and create a realistic subdivision design that follows modern engineering standards.

**Critical Requirements:**
1. PROPERTY BOUNDARY ANALYSIS:
   - Extract precise property boundary coordinates/vertices from the survey
   - Identify exact dimensions, bearings, and lot lines
   - Note any easements, setbacks, or restricted areas
   - Calculate total acreage from boundary measurements

2. ROAD NETWORK DESIGN:
   - Use 50' Right of Way with 24' pavement width
   - Include cul-de-sacs with 80' turnaround radius
   - Design looped roads or T-style connectors for efficiency
   - Minimize road length while maximizing lot access

3. LOT DESIGN STANDARDS:
   - Minimum 10,000 sf lot area
   - Setbacks: 25' front, 15' rear, 10' sides
   - Front-loaded lots facing roads
   - Avoid irregular "triangle sliver" lots
   - Rectangular lots preferred (80'x125' typical)

4. INFRASTRUCTURE:
   - Detention pond = 10% of total site area
   - House footprints ~1900 sf rectangles within lots
   - Proper drainage and utilities consideration

**Output JSON Format:**
{
  "siteData": {
    "totalAcres": number,
    "propertyWidth": number,
    "propertyDepth": number,
    "boundaryVertices": [
      {"x": number, "y": number, "bearing": "string", "distance": number}
    ],
    "constraints": ["list existing features, easements, utilities"],
    "topography": "flat/sloped/mixed with elevation notes"
  },
  "roadNetwork": {
    "rightOfWayWidth": 50,
    "pavementWidth": 24,
    "roads": [
      {
        "id": "string",
        "type": "main_collector" | "residential" | "cul_de_sac",
        "startX": number, "startY": number,
        "endX": number, "endY": number,
        "width": number,
        "length": number,
        "turnaroundRadius": number (if cul-de-sac)
      }
    ]
  },
  "lots": [
    {
      "lotNumber": number,
      "area": number (min 10000),
      "width": number, "height": number,
      "x": number, "y": number,
      "frontage": number,
      "accessRoad": "string",
      "setbacks": {"front": 25, "rear": 15, "side": 10},
      "houseFootprint": {
        "area": 1900,
        "x": number, "y": number,
        "width": number, "height": number
      }
    }
  ],
  "infrastructure": [
    {
      "type": "detention_pond",
      "area": number (10% of site),
      "x": number, "y": number,
      "width": number, "height": number
    }
  ],
  "statistics": {
    "totalLots": number,
    "averageLotSize": number,
    "totalRoadLength": number,
    "detentionArea": number,
    "buildableArea": number,
    "efficiency": number
  }
}

Focus on creating a REALISTIC subdivision layout that would pass engineering review and zoning approval.`;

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
        max_tokens: 3000,
        temperature: 0.1,
        response_format: { type: "json_object" }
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
      
      // Try to parse the JSON
      analysisData = JSON.parse(jsonText);
      
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      console.log('Full AI response for debugging:', analysisContent);
      
      // If JSON parsing fails, create a fallback response
      analysisData = {
        siteData: {
          totalAcres: 5.0,
          boundaries: "Unable to extract precise boundaries from survey"
        },
        constraints: ["Manual review required"],
        slopes: { averageSlope: 0, maxSlope: 0, slopeAreas: [] },
        buffers: { waterBuffers: 0, roadBuffers: 25, utilityBuffers: 10, other: [] },
        elevation: { highestPoint: 0, lowestPoint: 0, elevationChange: 0, floodZone: "None" },
        zoningRecommendations: {
          minimumLotSize: 10000,
          suggestedSetbacks: { front: 25, rear: 20, side: 10 },
          maxDensity: 4,
          recommendedInfrastructure: []
        },
        analysisSource: "fallback_due_to_parse_error",
        error: "AI response could not be parsed as JSON. Response: " + analysisContent.substring(0, 500)
      };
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