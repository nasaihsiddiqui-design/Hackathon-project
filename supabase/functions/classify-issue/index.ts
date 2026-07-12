import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface IssueInput {
  title: string;
  description: string;
}

interface ClassificationResult {
  category: string;
  summary: string;
  recommendedAction: string;
  urgency: "low" | "medium" | "high" | "critical";
}

/**
 * Rule-based issue classifier.
 * Categorizes maintenance issues based on keyword matching and provides
 * a structured summary with recommended actions.
 */
function classifyIssue(title: string, description: string): ClassificationResult {
  const text = `${title} ${description}`.toLowerCase();

  const categories: { keywords: string[]; category: string; action: string }[] = [
    {
      keywords: ["leak", "fluid", "oil", "water", "coolant", "hydraulic", "drip"],
      category: "Fluid Leak",
      action: "Inspect for source of leak, check fluid levels, and replace seals or gaskets as needed.",
    },
    {
      keywords: ["noise", "sound", "rattle", "grind", "squeak", "clunk", "bang", "knock"],
      category: "Mechanical Noise",
      action: "Perform mechanical inspection of moving parts, bearings, and joints. Lubricate or replace worn components.",
    },
    {
      keywords: ["electrical", "power", "wiring", "short", "fuse", "battery", "voltage", "circuit"],
      category: "Electrical Fault",
      action: "Check electrical connections, test voltage levels, inspect wiring for damage, and replace faulty components.",
    },
    {
      keywords: ["overheat", "temperature", "hot", "cooling", "fan", "thermal"],
      category: "Thermal Issue",
      action: "Inspect cooling system, check ventilation, verify thermostat operation, and clean heat sinks.",
    },
    {
      keywords: ["vibration", "shake", "wobble", "unstable", "balance"],
      category: "Vibration",
      action: "Check mounting bolts, inspect rotating components for balance, and verify structural integrity.",
    },
    {
      keywords: ["crack", "broken", "damage", "fracture", "split", "tear", "wear"],
      category: "Structural Damage",
      action: "Assess extent of damage, determine if repair or replacement is needed, and schedule accordingly.",
    },
    {
      keywords: ["software", "error", "crash", "freeze", "bug", "glitch", "display", "screen", "ui"],
      category: "Software Issue",
      action: "Check for software updates, review error logs, restart system, and report to development team if needed.",
    },
    {
      keywords: ["clean", "dirty", "dust", "debris", "clog", "blockage"],
      category: "Cleaning Required",
      action: "Schedule cleaning, remove debris, and establish regular cleaning intervals.",
    },
    {
      keywords: ["calibrat", "align", "accuracy", "measurement", "precision"],
      category: "Calibration Needed",
      action: "Perform calibration according to manufacturer specifications and document results.",
    },
    {
      keywords: ["replace", "install", "upgrade", "new part"],
      category: "Replacement/Upgrade",
      action: "Order replacement parts, schedule installation, and update asset documentation.",
    },
  ];

  let matched = categories[0];
  let found = false;

  for (const cat of categories) {
    if (cat.keywords.some((kw) => text.includes(kw))) {
      matched = cat;
      found = true;
      break;
    }
  }

  if (!found) {
    matched = {
      keywords: [],
      category: "General Maintenance",
      action: "Perform general inspection and diagnose the issue based on symptoms reported.",
    };
  }

  // Determine urgency based on keywords
  let urgency: ClassificationResult["urgency"] = "medium";
  if (text.match(/critical|emergency|danger|fire|smoke|explode|fail/)) {
    urgency = "critical";
  } else if (text.match(/urgent|serious|broken|stopped|not working|down/)) {
    urgency = "high";
  } else if (text.match(/minor|small|slight|occasional|sometimes/)) {
    urgency = "low";
  }

  const summary = `This issue has been classified as "${matched.category}" with ${urgency} urgency. ` +
    `Based on the reported symptoms, the recommended action is: ${matched.action} ` +
    `Issue title: "${title}".`;

  return {
    category: matched.category,
    summary,
    recommendedAction: matched.action,
    urgency,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    let input: IssueInput;

    if (req.method === "POST") {
      const body = await req.json();
      input = {
        title: body.title || "",
        description: body.description || "",
      };
    } else {
      return new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const result = classifyIssue(input.title, input.description);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
