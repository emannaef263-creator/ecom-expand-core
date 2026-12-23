export const action = async ({ request }) => {
  try {
    const body = await request.json();
    const title = body.title || "Smart Watch Pro";
    const features = body.features || "";
    const language = body.language || "Arabic";
    const aiResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + process.env.GROQ_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: "Return ONLY valid JSON with keys descriptionHtml, seoTitle, tags (array), suggestedPrice (string) in " + language + " for product: " + title + ". Features: " + features }],
        response_format: { type: "json_object" }
      })
    });
    const aiData = await aiResponse.json();
    if (!aiResponse.ok) return Response.json({ error: JSON.stringify(aiData) }, { status: 200 });
    const rawText = aiData.choices?.[0]?.message?.content || "{}";
    const parsed = JSON.parse(rawText);
    return Response.json({ aiResult: parsed });
  } catch (err) {
    return Response.json({ error: String(err.message || err) }, { status: 200 });
  }
};
