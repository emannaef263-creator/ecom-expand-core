import { authenticate } from "../shopify.server";
export const action = async ({ request }) => {
  try {
    const { admin } = await authenticate.admin(request);
    const body = await request.json();
    const title = body.title || "Sample Product";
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
    const rawText = aiData.choices && aiData.choices[0] && aiData.choices[0].message ? aiData.choices[0].message.content : "{}";
    const parsed = JSON.parse(rawText);
    await admin.graphql("#graphql\n mutation createAIProduct($product: ProductCreateInput!) { productCreate(product: $product) { product { id } } }", {
      variables: { product: { title, descriptionHtml: parsed.descriptionHtml || "", tags: parsed.tags || [], seo: { title: parsed.seoTitle || title } } }
    });
    return Response.json({ aiResult: parsed });
  } catch (err) {
    if (err instanceof Response) return err;
    return Response.json({ error: String(err.message || err) }, { status: 200 });
  }
};
